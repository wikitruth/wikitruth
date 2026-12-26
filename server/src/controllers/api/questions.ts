'use strict';
import { entryListScope } from './entryListScope';
import type { FlowUtilsModule } from '../../types/legacyModules';

import type { Router } from 'express';
import type { WikitruthRequest, WikitruthResponse } from '../../types/http';
import type { AuthUser } from '../../types/auth';
import type { ServiceEntry, ServiceQuery } from '../../services/serviceTypes';
import type { WikitruthConstants } from '../../types/constants';
import { applyViewModeFilter, withViewModeFilter } from './viewFilter';

import * as flowUtilsNs from '../../utils/flowUtils';
import appModForDb from '../../app';
import constantsMod from '../../models/constants';
const flowUtils = flowUtilsNs as unknown as FlowUtilsModule;
const constants = constantsMod as unknown as WikitruthConstants;
import * as utils from '../../utils/utils';
import { rejectBlockingDuplicate } from './duplicateWriteGuard';
import { recordEntryRevision } from './revisionWriteRecorder';
import * as questionsService from '../../services/questionsService';
import { applyLegacyEntryContext, resolveLegacyEntryContext } from './entryContext';

type QuestionDocument = {
  _id: unknown;
  title?: string;
  friendlyUrl?: string;
  content?: string;
  contentPreview?: string;
  references?: string;
  ownerId?: unknown;
  categoryId?: unknown;
  private?: boolean;
  createDate?: Date;
  editDate?: Date;
  editUserId?: unknown;
  createUserId?: unknown;
  save: () => Promise<QuestionDocument>;
};

const db = (appModForDb as unknown as { db: { models: Record<string, any> } }).db.models;
type QuestionListResponse = {
  screening?: {
    status?: number;
  };
  questions?: ServiceEntry[];
};

type QuestionWriteBody = {
  argumentId?: string;
  artifactId?: string;
  title?: unknown;
  description?: unknown;
  content?: unknown;
  references?: unknown;
  topicId?: unknown;
  ownerId?: unknown;
  groupId?: unknown;
  private?: unknown;
};

function attachQuestions(router: Router) {
  router.get('/', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      await GET_questions(req, res);
    } catch (error) {
      console.error('Error in GET /api/questions:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/entry/:id', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      await GET_question_entry(req, res);
    } catch (error) {
      console.error('Error in GET /api/questions/entry/:id:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.post('/', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      await POST_question_create(req, res);
    } catch (error) {
      console.error('Error in POST /api/questions:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.put('/entry/:id', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      await PUT_question_update(req, res);
    } catch (error) {
      console.error('Error in PUT /api/questions/entry/:id:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
};

async function GET_questions(req: WikitruthRequest, res: WikitruthResponse) {
  const model: QuestionListResponse = {};
  flowUtils.setScreeningModel(req, model);

  const query: ServiceQuery = {
    ...entryListScope('question', req.query),
    private: false,
  };

  applyViewModeFilter(req, query as Record<string, unknown>, model.screening?.status);


  const questions = await questionsService.getQuestionsList(query, {
    limit: 50,
    req: req,
  });

  model.questions = questions;
  delete model.screening;

  res.json(model);
}

async function GET_question_entry(req: WikitruthRequest, res: WikitruthResponse) {
  const questionId = String(req.params.id || '').trim();

  if (!questionId) {
    return res.status(400).json({ error: 'Question id is required' });
  }

  const question = await questionsService.getQuestionEntry(questionId, req);

  if (!question) {
    return res.status(404).json({ error: 'Question not found' });
  }

  const context = await resolveLegacyEntryContext(req, constants.OBJECT_TYPES.question, questionId);
  applyLegacyEntryContext(question, context);

  const [answers, issues, opinions] = await Promise.all([
    db.Answer.find(withViewModeFilter(req, {
      $or: [
        { questionId: questionId },
        { ownerType: constants.OBJECT_TYPES.question, ownerId: questionId },
      ],
      private: false,
    })).sort({ editDate: -1 }).limit(5).lean(),
    db.Issue.find(withViewModeFilter(req, {
      ownerType: constants.OBJECT_TYPES.question,
      ownerId: questionId,
      private: false,
    })).sort({ editDate: -1 }).limit(5).lean(),
    db.Opinion.find(withViewModeFilter(req, {
      parentId: null,
      ownerType: constants.OBJECT_TYPES.question,
      ownerId: questionId,
      private: false,
    })).sort({ editDate: -1 }).limit(5).lean(),
  ]);

  await flowUtils.setEditorsUsername(answers);
  answers.forEach(function (result: Record<string, unknown>) {
    flowUtils.appendEntryExtras(result, constants.OBJECT_TYPES.answer, req);
  });

  await flowUtils.setEditorsUsername(issues);
  issues.forEach(function (result: Record<string, unknown>) {
    flowUtils.appendEntryExtras(result, constants.OBJECT_TYPES.issue, req);
  });

  await flowUtils.setEditorsUsername(opinions);
  opinions.forEach(function (result: Record<string, unknown>) {
    flowUtils.appendEntryExtras(result, constants.OBJECT_TYPES.opinion, req);
  });

  const topicLinks = context.topicLink?.topic ? [context.topicLink.topic] : [];

  res.json({
    topic: context.topic || question.parentTopic || null,
    parentTopic: context.parentTopic || null,
    grandParentTopic: context.grandParentTopic || null,
    topicLinks: topicLinks,
    question: question,
    answers: answers,
    issues: issues,
    opinions: opinions,
  });
}

function canEditEntry(entry: QuestionDocument | null, user: AuthUser | undefined): boolean {
  if (!entry || !user) {
    return false;
  }

  if (typeof user.canPlayRoleOf === 'function' && user.canPlayRoleOf('admin')) {
    return true;
  }

  return String(entry.createUserId || '') === String(user._id || user.id || '');
}

async function POST_question_create(req: WikitruthRequest, res: WikitruthResponse) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const body = (req.body || {}) as QuestionWriteBody;
  const title = String(body.title || '').trim();
  const description = String(body.description || body.content || '').trim();
  const references = String(body.references || '').trim();
  const groupId = body.groupId || null;
  const topicOwnerId = body.topicId || body.ownerId || req.query.topic || null;
  const parentId = body.argumentId || body.artifactId;
  const parentKind = body.argumentId ? 'argument' : 'artifact';
  const parent = parentId ? await (body.argumentId ? db.Argument : db.Artifact)
    .findOne({ _id: parentId, private: false }).lean() : null;
  if (parentId && (!parent || (body.argumentId && body.artifactId))) {
    return res.status(400).json({ error: 'Select one public parent fact or artifact.' });
  }
  const ownerId = parent?._id || topicOwnerId || groupId || null;
  const ownerType = parent ? constants.OBJECT_TYPES[parentKind]
    : topicOwnerId ? constants.OBJECT_TYPES.topic : groupId ? constants.OBJECT_TYPES.group : constants.OBJECT_TYPES.topic;
  const isPrivate = Boolean(body.private);

  if (!title || title.length < 3) {
    return res.status(400).json({ error: 'Title must be at least 3 characters' });
  }

  if (!description || description.length < 10) {
    return res.status(400).json({ error: 'Description must be at least 10 characters' });
  }

  if (await rejectBlockingDuplicate(res, constants.OBJECT_TYPES.question, {
    title,
    content: description,
    ownerType,
    ownerId,
    groupId,
    private: isPrivate || Boolean(groupId),
  })) {
    return;
  }

  const now = new Date();
  const question = await db.Question.create({
    title: title,
    content: description,
    contentPreview: description.slice(0, 240),
    references: references,
    friendlyUrl: utils.urlify(title),
    ownerType: ownerType,
    ownerId: ownerId,
    groupId: groupId,
    categoryId: parent ? parent.categoryId || parent.ownerId : ownerId,
    createDate: now,
    editDate: now,
    createUserId: req.user._id,
    editUserId: req.user._id,
    screening: {
      status: constants.SCREENING_STATUS.status0.code,
    },
    private: isPrivate || Boolean(groupId),
  });

  await recordEntryRevision({
    req,
    objectType: constants.OBJECT_TYPES.question,
    entry: question,
    source: 'create',
    summary: 'Question created',
  });

  res.status(201).json({
    success: true,
    question: {
      _id: question._id,
      title: question.title,
      friendlyUrl: question.friendlyUrl || utils.urlify(question.title || ''),
      content: question.content,
      references: question.references,
      ownerId: question.ownerId,
      private: question.private,
      createDate: question.createDate,
      editDate: question.editDate,
    },
  });
}

async function PUT_question_update(req: WikitruthRequest, res: WikitruthResponse) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const questionId = String(req.params.id || '').trim();
  if (!questionId) {
    return res.status(400).json({ error: 'Question id is required' });
  }

  const question = await db.Question.findById(questionId);
  if (!question) {
    return res.status(404).json({ error: 'Question not found' });
  }

  if (!canEditEntry(question, req.user)) {
    return res.status(403).json({ error: 'Not allowed to edit this question' });
  }

  const body = (req.body || {}) as QuestionWriteBody;

  if (typeof body.title !== 'undefined') {
    const title = String(body.title || '').trim();
    if (!title || title.length < 3) {
      return res.status(400).json({ error: 'Title must be at least 3 characters' });
    }
    question.title = title;
    question.friendlyUrl = utils.urlify(title);
  }

  if (typeof body.description !== 'undefined' || typeof body.content !== 'undefined') {
    const content = String(body.description || body.content || '').trim();
    if (!content || content.length < 10) {
      return res.status(400).json({ error: 'Description must be at least 10 characters' });
    }
    question.content = content;
    question.contentPreview = content.slice(0, 240);
  }

  if (typeof body.references !== 'undefined') {
    question.references = String(body.references || '').trim();
  }

  if (typeof body.private !== 'undefined') {
    question.private = Boolean(body.private);
  }

  if (typeof body.topicId !== 'undefined' || typeof body.ownerId !== 'undefined') {
    question.ownerId = body.topicId || body.ownerId || null;
    question.categoryId = question.ownerId;
  }

  question.editDate = new Date();
  question.editUserId = req.user._id;
  await question.save();
  await recordEntryRevision({
    req,
    objectType: constants.OBJECT_TYPES.question,
    entry: question,
    source: 'update',
    summary: 'Question updated',
  });

  res.json({
    success: true,
    question: {
      _id: question._id,
      title: question.title,
      friendlyUrl: question.friendlyUrl || utils.urlify(question.title || ''),
      content: question.content,
      references: question.references,
      ownerId: question.ownerId,
      private: question.private,
      createDate: question.createDate,
      editDate: question.editDate,
    },
  });
}

namespace attachQuestions {
  export const createEntry = POST_question_create;
  export const updateEntry = PUT_question_update;
}

export = attachQuestions;

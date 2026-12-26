'use strict';
import type { ConstantsModule, UtilsModule } from '../../types/legacyModules';

import type { Router } from 'express';
import type { WikitruthRequest, WikitruthResponse, WikitruthNext } from '../../types/http';
import appModForDb from '../../app';
const db = (appModForDb as unknown as { db: { models: Record<string, any> } }).db.models;
import * as utils from '../../utils/utils';
import constantsMod from '../../models/constants';
const constants = constantsMod as unknown as ConstantsModule;
export = function (router: Router) {
  // Get all groups (public and private based on user)
  router.get('/', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      let results = await db.Group
        .find({})
        .sort({ title: 1 })
        .lean();
      
      results.forEach(function (result: Record<string, unknown>) {
        result.friendlyUrl = utils.urlify(result.title);
      });

      const model: Record<string, unknown> = {};
      
      if (req.user) {
        const currentUser = req.user as unknown as { id?: unknown; _id?: unknown };
        model.privateGroups = results.filter(function (group: Record<string, unknown>) {
          const members = (group.members as Array<Record<string, unknown>> | undefined) || [];
          return group.privacyType !== constants.GROUP_PRIVACY_TYPES.type10.code
            && members.some(function (member: Record<string, unknown>) {
              return String(member.userId || '') === String(currentUser.id || currentUser._id || '');
            });
        });
      }
      
      model.publicGroups = results.filter(function (group: Record<string, unknown>) {
        return group.privacyType === constants.GROUP_PRIVACY_TYPES.type10.code;
      });

      res.json(model);
    } catch (err) {
      console.error('Error fetching groups:', err);
      res.status(500).json({ error: 'Failed to fetch groups' });
    }
  });

  // Get single group details
  router.get('/entry/:id', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      const group = await db.Group
        .findById(req.params.id)
        .populate('members.userId', 'username email')
        .lean();

      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      if (!canViewGroup(group, req.user)) {
        return res.status(403).json({ error: 'Group is private' });
      }

      group.friendlyUrl = utils.urlify(group.title);

      res.json({ group: group });
    } catch (err) {
      console.error('Error fetching group:', err);
      res.status(500).json({ error: 'Failed to fetch group' });
    }
  });

  // Get group posts across entity types
  router.get('/entry/:id/stats', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      const group = await db.Group.findById(req.params.id).lean();
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      if (!canViewGroup(group, req.user)) {
        return res.status(403).json({ error: 'Group is private' });
      }

      const filter = buildGroupContentFilter(group, req.user);
      const totals = await countGroupContributions(group._id, filter);

      res.json({
        success: true,
        group: {
          _id: group._id,
          title: group.title,
          friendlyUrl: group.friendlyUrl || utils.urlify(group.title || ''),
          privacyType: group.privacyType,
        },
        totals: totals,
      });
    } catch (err) {
      console.error('Error fetching group contribution stats:', err);
      res.status(500).json({ error: 'Failed to fetch group contribution stats' });
    }
  });

  // Get group posts across entity types
  router.get('/entry/:id/posts', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      const group = await db.Group.findById(req.params.id).lean();
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      if (!canViewGroup(group, req.user)) {
        return res.status(403).json({ error: 'Group is private' });
      }

      const limit = Math.min(Math.max(Number(req.query?.limit || 25), 1), 100);
      const filter = buildGroupContentFilter(group, req.user);

      const [topics, argumentsList, questions, issues, opinions, artifacts, answers] = await Promise.all([
        db.Topic
          .find({
            ...filter,
            $or: [
              { groupId: group._id },
              { ownerType: constants.OBJECT_TYPES.group, ownerId: group._id },
            ],
          })
          .sort({ editDate: -1 })
          .limit(limit)
          .lean(),
        db.Argument
          .find({
            ...filter,
            $or: [{ groupId: group._id }, { private: true, createUserId: group._id }],
          })
          .sort({ editDate: -1 })
          .limit(limit)
          .lean(),
        db.Question
          .find({
            ...filter,
            $or: [{ groupId: group._id }, { private: true, createUserId: group._id }],
          })
          .sort({ editDate: -1 })
          .limit(limit)
          .lean(),
        db.Issue
          .find({
            ...filter,
            $or: [{ groupId: group._id }, { private: true, createUserId: group._id }],
          })
          .sort({ editDate: -1 })
          .limit(limit)
          .lean(),
        db.Opinion
          .find({
            ...filter,
            $or: [{ groupId: group._id }, { private: true, createUserId: group._id }],
          })
          .sort({ editDate: -1 })
          .limit(limit)
          .lean(),
        db.Artifact
          .find({
            ...filter,
            $or: [{ groupId: group._id }, { private: true, createUserId: group._id }],
          })
          .sort({ editDate: -1 })
          .limit(limit)
          .lean(),
        db.Answer
          .find({
            ...filter,
            $or: [{ groupId: group._id }, { private: true, createUserId: group._id }],
          })
          .sort({ editDate: -1 })
          .limit(limit)
          .lean(),
      ]);

      const mapFriendlyUrl = function (entry: Record<string, unknown> | null | undefined) {
        if (!entry) return entry;
        return {
          ...entry,
          friendlyUrl: entry.friendlyUrl || utils.urlify(String(entry.title || '')),
        };
      };

      const legacy = req.app.locals.legacyCompatibility;
      const friendlyUrl = group.friendlyUrl || utils.urlify(group.title || '') || String(group._id);
      res.json({
        success: true,
        legacyPostsPath: legacy?.mounted
          ? `${legacy.mountPath}/groups/${encodeURIComponent(friendlyUrl)}/${group._id}/posts`
          : null,
        group: {
          _id: group._id,
          title: group.title,
          friendlyUrl,
          privacyType: group.privacyType,
        },
        posts: {
          topics: topics.map(mapFriendlyUrl),
          arguments: argumentsList.map(mapFriendlyUrl),
          questions: questions.map(mapFriendlyUrl),
          issues: issues.map(mapFriendlyUrl),
          opinions: opinions.map(mapFriendlyUrl),
          artifacts: artifacts.map(mapFriendlyUrl),
          answers: answers.map(mapFriendlyUrl),
        },
        totals: {
          topics: topics.length,
          arguments: argumentsList.length,
          questions: questions.length,
          issues: issues.length,
          opinions: opinions.length,
          artifacts: artifacts.length,
          answers: answers.length,
        },
      });
    } catch (err) {
      console.error('Error fetching group posts:', err);
      res.status(500).json({ error: 'Failed to fetch group posts' });
    }
  });

  // Create group
  router.post('/', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const title = String(req.body?.title || '').trim();
      const description = String(req.body?.description || '').trim();
      const privacyType = Number(req.body?.privacyType || constants.GROUP_PRIVACY_TYPES.type10.code);

      if (!title || title.length < 3) {
        return res.status(400).json({ error: 'Title must be at least 3 characters' });
      }

      const now = new Date();
      const group = await db.Group.create({
        title: title,
        description: description,
        friendlyUrl: utils.urlify(title),
        privacyType: privacyType,
        createDate: now,
        editDate: now,
        createUserId: req.user._id,
        editUserId: req.user._id,
        members: [
          {
            userId: req.user._id,
            roleType: constants.GROUP_ROLE_TYPES.type20.code,
          },
        ],
      });

      res.status(201).json({
        success: true,
        group: {
          _id: group._id,
          title: group.title,
          description: group.description,
          friendlyUrl: group.friendlyUrl || utils.urlify(group.title),
          privacyType: group.privacyType,
          members: group.members,
          createDate: group.createDate,
          editDate: group.editDate,
        },
      });
    } catch (err) {
      console.error('Error creating group:', err);
      res.status(500).json({ error: 'Failed to create group' });
    }
  });

  // Update group
  router.put('/entry/:id', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const group = await db.Group.findById(req.params.id);
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      if (!isGroupManager(group, req.user)) {
        return res.status(403).json({ error: 'Not allowed to manage this group' });
      }

      if (typeof req.body?.title !== 'undefined') {
        const title = String(req.body.title || '').trim();
        if (!title || title.length < 3) {
          return res.status(400).json({ error: 'Title must be at least 3 characters' });
        }
        group.title = title;
        group.friendlyUrl = utils.urlify(title);
      }

      if (typeof req.body?.description !== 'undefined') {
        group.description = String(req.body.description || '').trim();
      }

      if (typeof req.body?.privacyType !== 'undefined') {
        group.privacyType = Number(req.body.privacyType || constants.GROUP_PRIVACY_TYPES.type10.code);
      }

      group.editDate = new Date();
      group.editUserId = req.user._id;
      await group.save();

      res.json({
        success: true,
        group: {
          _id: group._id,
          title: group.title,
          description: group.description,
          friendlyUrl: group.friendlyUrl || utils.urlify(group.title),
          privacyType: group.privacyType,
          members: group.members,
          createDate: group.createDate,
          editDate: group.editDate,
        },
      });
    } catch (err) {
      console.error('Error updating group:', err);
      res.status(500).json({ error: 'Failed to update group' });
    }
  });

  // Join group as member
  router.post('/entry/:id/members', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const group = await db.Group.findById(req.params.id);
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }

      const userId = String(req.body?.userId || req.user._id);
      const exists = (group.members || []).some(function (member: Record<string, unknown>) {
        return String(member.userId || '') === userId;
      });
      if (!exists) {
        group.members.push({
          userId: userId,
          roleType: constants.GROUP_ROLE_TYPES.type10.code,
        });
        group.editDate = new Date();
        group.editUserId = req.user._id;
        await group.save();
      }

      res.json({ success: true });
    } catch (err) {
      console.error('Error joining group:', err);
      res.status(500).json({ error: 'Failed to join group' });
    }
  });

  // Leave/remove group member
  router.delete('/entry/:id/members/:userId', async function (req: WikitruthRequest, res: WikitruthResponse) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const group = await db.Group.findById(req.params.id);
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }

      const targetUserId = String(req.params.userId || '');
      const currentUserId = String(req.user._id || req.user.id || '');
      const canManage = isGroupManager(group, req.user);
      const isSelf = targetUserId === currentUserId;
      if (!canManage && !isSelf) {
        return res.status(403).json({ error: 'Not allowed to remove this member' });
      }

      group.members = (group.members || []).filter(function (member: Record<string, unknown>) {
        return String(member.userId || '') !== targetUserId;
      });
      group.editDate = new Date();
      group.editUserId = req.user._id;
      await group.save();

      res.json({ success: true });
    } catch (err) {
      console.error('Error removing group member:', err);
      res.status(500).json({ error: 'Failed to remove group member' });
    }
  });
};

type GroupMemberLike = { userId?: unknown; roleType?: unknown };
type GroupLike = { _id?: unknown; createUserId?: unknown; privacyType?: unknown; members?: GroupMemberLike[] } | null | undefined;
type UserLike = { _id?: unknown; id?: unknown; canPlayRoleOf?: (role: string) => boolean } | null | undefined;

function isGroupManager(group: GroupLike, user: UserLike) {
  if (!group || !user) {
    return false;
  }
  if (user.canPlayRoleOf && user.canPlayRoleOf('admin')) {
    return true;
  }

  const userId = String(user._id || user.id || '');
  if (String(group.createUserId || '') === userId) {
    return true;
  }

  return (group.members || []).some(function (member: GroupMemberLike) {
    return resolveMemberUserId(member) === userId
      && Number(member.roleType || constants.GROUP_ROLE_TYPES.type10.code) === constants.GROUP_ROLE_TYPES.type20.code;
  });
}

function resolveUserId(user: UserLike): string {
  return String(user?._id || user?.id || '');
}

function resolveMemberUserId(member: GroupMemberLike | null | undefined): string {
  if (!member) {
    return '';
  }
  if (typeof member.userId === 'object' && member.userId !== null) {
    const obj = member.userId as { _id?: unknown; id?: unknown };
    return String(obj._id || obj.id || '');
  }
  return String(member.userId || '');
}

function isGroupMember(group: GroupLike, user: UserLike): boolean {
  const userId = resolveUserId(user);
  if (!userId || !group) {
    return false;
  }
  if (String(group.createUserId || '') === userId) {
    return true;
  }
  return (group.members || []).some(function (member: GroupMemberLike) {
    return resolveMemberUserId(member) === userId;
  });
}

function canViewGroup(group: GroupLike, user: UserLike): boolean {
  if (!group) {
    return false;
  }
  if (Number(group.privacyType || constants.GROUP_PRIVACY_TYPES.type10.code) === constants.GROUP_PRIVACY_TYPES.type10.code) {
    return true;
  }
  if (!user) {
    return false;
  }
  if (user.canPlayRoleOf && user.canPlayRoleOf('admin')) {
    return true;
  }
  return isGroupMember(group, user);
}

function buildGroupContentFilter(group: GroupLike, user: UserLike): Record<string, unknown> {
  if (!user) {
    return { private: { $ne: true } };
  }
  if (user.canPlayRoleOf && user.canPlayRoleOf('admin')) {
    return {};
  }
  if (isGroupMember(group, user)) {
    return {};
  }
  return { private: { $ne: true } };
}

async function countGroupContributions(groupId: unknown, filter: Record<string, unknown>) {
  const groupOrPrivateOwnerQuery = {
    $or: [{ groupId: groupId }, { private: true, createUserId: groupId }],
  };
  const [topics, argumentsCount, questions, answers, artifacts, issues, opinions] = await Promise.all([
    db.Topic.countDocuments({
      ...filter,
      $or: [{ groupId: groupId }, { ownerType: constants.OBJECT_TYPES.group, ownerId: groupId }],
    }),
    db.Argument.countDocuments({
      ...filter,
      ...groupOrPrivateOwnerQuery,
    }),
    db.Question.countDocuments({
      ...filter,
      ...groupOrPrivateOwnerQuery,
    }),
    db.Answer.countDocuments({
      ...filter,
      ...groupOrPrivateOwnerQuery,
    }),
    db.Artifact.countDocuments({
      ...filter,
      ...groupOrPrivateOwnerQuery,
    }),
    db.Issue.countDocuments({
      ...filter,
      ...groupOrPrivateOwnerQuery,
    }),
    db.Opinion.countDocuments({
      ...filter,
      ...groupOrPrivateOwnerQuery,
    }),
  ]);

  return {
    topics,
    arguments: argumentsCount,
    questions,
    answers,
    artifacts,
    issues,
    opinions,
    contributions: topics + argumentsCount + questions + answers + artifacts + issues + opinions,
  };
}

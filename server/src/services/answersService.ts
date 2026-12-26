'use strict';

import type { FlowUtilsContract, LeanModel, ServiceEntry, ServiceListOptions, ServiceQuery, ServiceSort } from './serviceTypes';
import type { WikitruthConstants } from '../types/constants';

import * as flowUtilsNs from '../utils/flowUtils';
import constantsMod from '../models/constants';
import appModForDb from '../app';
const flowUtils = flowUtilsNs as unknown as FlowUtilsContract;
const constants = constantsMod as unknown as WikitruthConstants;
const db = (appModForDb as unknown as { db: { models: {
  Answer: LeanModel<ServiceEntry>;
} } }).db.models;
/**
 * Get list of answers
 * @param {Object} query - MongoDB query object
 * @param {Object} options - Options like limit, sort
 * @returns {Promise<Array>} Array of answers
 */
async function getAnswersList(query: ServiceQuery, options: ServiceListOptions = {}): Promise<ServiceEntry[]> {
  const limit = options.limit ?? 50;
  const sort = (options.sort ?? { editDate: -1 }) as ServiceSort;
  
  const cursor = db.Answer.find(query).sort(sort);
  if (options.skip) cursor.skip(options.skip);
  const results = await cursor.limit(limit).lean();
  
  await flowUtils.setEntryParents(results, constants.OBJECT_TYPES.answer);
  await flowUtils.setEditorsUsername(results);
  
  results.forEach(function (result) {
    flowUtils.appendEntryExtras(result, constants.OBJECT_TYPES.answer);
  });
  
  return results;
}

/**
 * Get single answer entry with details
 * @param {String} answerId - Answer ID
 * @param {Object} req - Express request object (for appendEntryExtras)
 * @returns {Promise<Object>} Answer object
 */
async function getAnswerEntry(answerId: string, req: ServiceListOptions['req']): Promise<ServiceEntry | null> {
  const answer = await db.Answer.findById(answerId).lean();
  
  if (!answer) {
    return null;
  }
  
  await flowUtils.setUsername(answer);
  await flowUtils.setEntryParent(answer, constants.OBJECT_TYPES.answer);
  flowUtils.appendEntryExtras(answer, constants.OBJECT_TYPES.answer, req);
  
  return answer;
}

export {
  getAnswersList,
  getAnswerEntry,
};

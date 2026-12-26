import constants from '../models/constants';

type ParentFields<T> = { questionId?: T; ownerType?: unknown; ownerId?: T };

export function answerQuestionId<T>(answer: ParentFields<T>): T | undefined {
  return answer.questionId ?? (answer.ownerType === constants.OBJECT_TYPES.question ? answer.ownerId : undefined);
}

export function answerParentQuery(id?: unknown) {
  // A modern reference wins if an imported answer has since moved to another question.
  return {
    $or: [
      { questionId: id || { $ne: null } },
      { questionId: null, ownerType: constants.OBJECT_TYPES.question, ownerId: id || { $ne: null } },
    ],
  };
}

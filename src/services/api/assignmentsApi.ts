import type { Assignment, ExchangeDetail } from '@/types';
import { ApiServiceError, buildAssignmentFromResponse, getAssignment } from '../api';
import { exchangesApi } from './exchangesApi';

/**
 * Assignment endpoints. The backend derives the caller from the Cognito token —
 * the frontend never asks for, receives, or stores anyone else's assignment.
 */
export const assignmentsApi = {
  async getMine(exchangeId: string, detail?: ExchangeDetail): Promise<Assignment> {
    const [response, resolvedDetail] = await Promise.all([
      getAssignment(exchangeId),
      detail ? Promise.resolve(detail) : exchangesApi.get(exchangeId),
    ]);
    return buildAssignmentFromResponse(exchangeId, response, resolvedDetail);
  },

  async sendAnonymousHint(_exchangeId: string): Promise<{ sent: boolean }> {
    throw new ApiServiceError('Anonymous hints are not enabled on this backend yet.', 501);
  },
};

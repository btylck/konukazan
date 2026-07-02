import { useMemo } from "react";
import { canUseFeature, getUserPlan } from "../lib/plans";

export function usePlan(user = {}) {
  return useMemo(() => {
    const plan = getUserPlan(user);
    return {
      ...plan,
      canUse: (featureKey) => canUseFeature(user, featureKey),
    };
  }, [user]);
}

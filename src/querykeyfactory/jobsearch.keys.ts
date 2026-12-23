const jobSearchKeys = {
  all: ["job-search"] as const,
  latest: (userId?: string) => [...jobSearchKeys.all, "latest", userId] as const,
  history: () => [...jobSearchKeys.all, "history"] as const,
};

export default jobSearchKeys;

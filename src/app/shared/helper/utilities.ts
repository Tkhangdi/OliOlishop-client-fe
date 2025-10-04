export const createPayload = <T extends {}>(
  data: T,
  id?: string,
  type?: string
) => {
  const payload: T = {} as T;
  Object.assign(payload, data);

  return {
    data: { id, type, attributes: payload },
  };
};

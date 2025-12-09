function getTimestamp(date: Date) {
  return date.getTime();
}

export function skVarTime(variable: string, time?: Date) {
  const timestamp = getTimestamp(time || new Date());
  return `VAR#${variable}#TIME#${timestamp}`;
}

export function skVarValueTime(variable: string, value: string, time?: Date) {
  const timestamp = getTimestamp(time || new Date());
  return `VAR#${variable}#VALUE#${value}#TIME#${timestamp}`;
}

export function skGroupTime(group: string, time?: Date) {
  const timestamp = getTimestamp(time || new Date());
  return `GROUP#${group}#TIME#${timestamp}`;
}

export function skGroupVarTime(group: string, variable: string, time?: Date) {
  const timestamp = getTimestamp(time || new Date());
  return `GROUP#${group}#VAR#${variable}#TIME#${timestamp}`;
}

export function skValueTime(value: string, time?: Date) {
  const timestamp = getTimestamp(time || new Date());
  return `VALUE#${value}#TIME#${timestamp}`;
}
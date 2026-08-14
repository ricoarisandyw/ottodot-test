/**
 * Zero-dependency JSON to YAML Serializer
 * Converts nested JavaScript objects/arrays into clean, valid OpenAPI-compatible YAML.
 */

function formatKey(key: string): string {
  if (
    /^\d+$/.test(key) ||
    /[:#\[\]{},&*?|<>=!%@`\\\/]/.test(key) ||
    /^(true|false|null|yes|no)$/i.test(key) ||
    key.includes(' ') ||
    key.startsWith('$')
  ) {
    return JSON.stringify(key);
  }
  return key;
}

function formatStringValue(str: string, indentLevel: number): string {
  if (str === '') return "''";

  if (str.includes('\n')) {
    const indent = '  '.repeat(indentLevel);
    const lines = str.split('\n');
    return '|\n' + lines.map(line => indent + line).join('\n');
  }

  const needsQuotes =
    /[:#\[\]{},&*?|<>=!%@`\\\/]/.test(str) ||
    /^(true|false|null|yes|no|on|off)$/i.test(str) ||
    /^[0-9]+(\.[0-9]+)?$/.test(str) ||
    str.startsWith(' ') ||
    str.endsWith(' ') ||
    str.startsWith('-') ||
    str.startsWith('?') ||
    str.startsWith('#');

  if (needsQuotes) {
    return JSON.stringify(str);
  }

  return str;
}

export function stringifyYaml(value: any, indentLevel = 0): string {
  const indent = '  '.repeat(indentLevel);

  if (value === null || value === undefined) {
    return 'null';
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  if (typeof value === 'number') {
    return String(value);
  }

  if (typeof value === 'string') {
    return formatStringValue(value, indentLevel);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';

    const allPrimitives = value.every(
      item => typeof item !== 'object' || item === null
    );

    if (allPrimitives) {
      return value.map(item => `${indent}- ${stringifyYaml(item, indentLevel + 1)}`).join('\n');
    }

    return value
      .map(item => {
        if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
          const entries = Object.entries(item).filter(([_, v]) => v !== undefined);
          if (entries.length === 0) return `${indent}- {}`;

          const [firstKey, firstVal] = entries[0];
          const formattedFirstKey = formatKey(firstKey);

          let firstValStr: string;
          let isFirstValMultiline = false;

          if (firstVal === null || firstVal === undefined) {
            firstValStr = 'null';
          } else if (typeof firstVal === 'boolean' || typeof firstVal === 'number') {
            firstValStr = String(firstVal);
          } else if (typeof firstVal === 'string') {
            firstValStr = formatStringValue(firstVal, indentLevel + 2);
            if (firstValStr.startsWith('|\n')) {
              isFirstValMultiline = true;
            }
          } else if (Array.isArray(firstVal)) {
            if (firstVal.length === 0) {
              firstValStr = '[]';
            } else {
              firstValStr = '\n' + stringifyYaml(firstVal, indentLevel + 2);
              isFirstValMultiline = true;
            }
          } else {
            if (Object.keys(firstVal).length === 0) {
              firstValStr = '{}';
            } else {
              firstValStr = '\n' + stringifyYaml(firstVal, indentLevel + 2);
              isFirstValMultiline = true;
            }
          }

          let itemText = `${indent}- ${formattedFirstKey}:${isFirstValMultiline ? '' : ' '}${firstValStr}`;

          for (let i = 1; i < entries.length; i++) {
            const [k, v] = entries[i];
            const formattedK = formatKey(k);
            const childIndent = '  '.repeat(indentLevel + 1);

            if (v === null || v === undefined) {
              itemText += `\n${childIndent}${formattedK}: null`;
            } else if (typeof v === 'boolean' || typeof v === 'number') {
              itemText += `\n${childIndent}${formattedK}: ${v}`;
            } else if (typeof v === 'string') {
              const strVal = formatStringValue(v, indentLevel + 2);
              itemText += `\n${childIndent}${formattedK}: ${strVal}`;
            } else if (Array.isArray(v)) {
              if (v.length === 0) {
                itemText += `\n${childIndent}${formattedK}: []`;
              } else {
                itemText += `\n${childIndent}${formattedK}:\n${stringifyYaml(v, indentLevel + 2)}`;
              }
            } else {
              if (Object.keys(v).length === 0) {
                itemText += `\n${childIndent}${formattedK}: {}`;
              } else {
                itemText += `\n${childIndent}${formattedK}:\n${stringifyYaml(v, indentLevel + 2)}`;
              }
            }
          }

          return itemText;
        } else {
          return `${indent}- ${stringifyYaml(item, indentLevel + 1)}`;
        }
      })
      .join('\n');
  }

  if (typeof value === 'object') {
    const keys = Object.keys(value).filter(k => value[k] !== undefined);
    if (keys.length === 0) return '{}';

    return keys
      .map(key => {
        const val = value[key];
        const formattedKey = formatKey(key);

        if (val === null || val === undefined) {
          return `${indent}${formattedKey}: null`;
        }
        if (typeof val === 'boolean' || typeof val === 'number') {
          return `${indent}${formattedKey}: ${val}`;
        }
        if (typeof val === 'string') {
          const strVal = formatStringValue(val, indentLevel + 1);
          return `${indent}${formattedKey}: ${strVal}`;
        }
        if (Array.isArray(val)) {
          if (val.length === 0) {
            return `${indent}${formattedKey}: []`;
          }
          return `${indent}${formattedKey}:\n${stringifyYaml(val, indentLevel + 1)}`;
        }
        if (Object.keys(val).length === 0) {
          return `${indent}${formattedKey}: {}`;
        }
        return `${indent}${formattedKey}:\n${stringifyYaml(val, indentLevel + 1)}`;
      })
      .join('\n');
  }

  return String(value);
}

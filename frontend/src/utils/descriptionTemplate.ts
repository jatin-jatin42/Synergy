// import type { Task } from '@/types/task.types';

// --- TYPES ---

export type TemplateKeyType = 
  | 'single-line' 
  | 'multiline' 
  | 'richtext' 
  | 'mention' 
  | 'tags' 
  | 'list' 
  | 'code' 
  | 'select' 
  | 'date' 
  | 'file';

export interface TemplateKey {
  id: string;
  label: string;
  type: TemplateKeyType;
  placeholder?: string;
  required?: boolean;
}

export interface DescriptionTemplate {
  id: string;
  displayName: string;
  defaultExplanationKey: string;
  keys: TemplateKey[];
}

export interface ParsedDescription {
  templateId: string | null;
  fields: Record<string, any>;
  remainder: any; // The content of the default explanation key or free text
}

// --- CONFIGURATION ---

export const TEMPLATES: DescriptionTemplate[] = [
  {
    id: "concise",
    displayName: "Concise",
    defaultExplanationKey: "summary",
    keys: [
      { id: "topic", label: "Topic", type: "single-line", placeholder: "Short topic" },
      { id: "summary", label: "Summary", type: "richtext", placeholder: "Brief summary" },
      { id: "components", label: "Components", type: "tags", placeholder: "ui,api,auth" }
    ]
  },
  {
    id: "elaborate",
    displayName: "Elaborate",
    defaultExplanationKey: "explanation",
    keys: [
      { id: "topic", label: "Topic", type: "single-line", placeholder: "Short topic" },
      { id: "background", label: "Background", type: "multiline", placeholder: "Why this exists" },
      { id: "goal", label: "Goal", type: "multiline", placeholder: "What success looks like" },
      { id: "deliverables", label: "Deliverables", type: "list", placeholder: "Deliverable 1" },
      { id: "acceptance_criteria", label: "Acceptance Criteria", type: "multiline" },
      { id: "components", label: "Components", type: "tags" },
      { id: "dependencies", label: "Dependencies", type: "list" },
      { id: "explanation", label: "Explanation", type: "richtext" }
    ]
  },
  {
    id: "professional",
    displayName: "Professional",
    defaultExplanationKey: "notes",
    keys: [
      { id: "title", label: "Title", type: "single-line" },
      { id: "exec_summary", label: "Executive Summary", type: "multiline" },
      { id: "objective", label: "Objective", type: "multiline" },
      { id: "deliverables", label: "Deliverables", type: "list" },
      { id: "stakeholders", label: "Stakeholders", type: "mention" },
      { id: "timeline", label: "Timeline", type: "multiline" },
      { id: "risks", label: "Risks", type: "multiline" },
      { id: "notes", label: "Notes", type: "richtext" }
    ]
  },
  {
    id: "developer",
    displayName: "Developer",
    defaultExplanationKey: "explanation",
    keys: [
      { id: "ticket_type", label: "Ticket Type", type: "select", placeholder: "feature/bug/chore" },
      { id: "repo", label: "Repository", type: "single-line" },
      { id: "branch", label: "Branch", type: "single-line" },
      { id: "files_paths", label: "Files/Paths", type: "multiline" },
      { id: "setup_steps", label: "Setup Steps", type: "list" },
      { id: "commands", label: "Commands", type: "code" },
      { id: "tests", label: "Tests", type: "list" },
      { id: "explanation", label: "Explanation", type: "richtext" }
    ]
  },
  {
    id: "bug",
    displayName: "Bug",
    defaultExplanationKey: "description",
    keys: [
      { id: "title", label: "Title", type: "single-line" },
      { id: "severity", label: "Severity", type: "select", placeholder: "low/medium/high/critical" },
      { id: "environment", label: "Environment", type: "single-line" },
      { id: "steps_to_reproduce", label: "Steps to Reproduce", type: "list" },
      { id: "expected", label: "Expected Behavior", type: "multiline" },
      { id: "actual", label: "Actual Behavior", type: "multiline" },
      { id: "logs_or_screenshots", label: "Logs/Screenshots", type: "file" },
      { id: "description", label: "Description", type: "richtext" }
    ]
  },
  {
    id: "chore",
    displayName: "Chore",
    defaultExplanationKey: "notes",
    keys: [
      { id: "topic", label: "Topic", type: "single-line" },
      { id: "tasks", label: "Tasks", type: "list" },
      { id: "notes", label: "Notes", type: "richtext" }
    ]
  },
  {
    id: "design",
    displayName: "Design",
    defaultExplanationKey: "notes",
    keys: [
      { id: "title", label: "Title", type: "single-line" },
      { id: "mock_links", label: "Mock Links", type: "multiline" },
      { id: "assets", label: "Assets", type: "file" },
      { id: "feedback_points", label: "Feedback Points", type: "list" },
      { id: "notes", label: "Notes", type: "richtext" }
    ]
  }
];

// --- CONSTANTS ---

const HEADER_START = ":::TEMPLATE_METADATA:::";
const HEADER_END = ":::END_METADATA:::";

// --- PARSING & SERIALIZATION ---

/**
 * Parses the backend description string/object.
 * If it contains our structured header, extracts templateId and fields.
 * If not, treats it as free text (assigned to 'remainder').
 */
export const parseDescription = (description: any): ParsedDescription => {
  // 1. Handle legacy JSON (TipTap object)
  if (typeof description === 'object' && description !== null) {
    return { templateId: null, fields: {}, remainder: description };
  }

  // 2. Handle String
  if (typeof description === 'string') {
    const trimmed = description.trim();
    
    // Check for Header
    const startIndex = trimmed.indexOf(HEADER_START);
    const endIndex = trimmed.indexOf(HEADER_END);

    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      try {
        const jsonStr = trimmed.substring(startIndex + HEADER_START.length, endIndex).trim();
        const metadata = JSON.parse(jsonStr);
        
        const remainderRaw = trimmed.substring(endIndex + HEADER_END.length).trim();
        
        // Try to parse remainder as JSON if it looks like it (for richtext compatibility)
        let remainder = remainderRaw;
        if (remainderRaw.startsWith('{') && remainderRaw.endsWith('}')) {
             try {
                 remainder = JSON.parse(remainderRaw);
             } catch (e) { /* keep as string */ }
        }

        return {
          templateId: metadata.id,
          fields: metadata.fields || {},
          remainder
        };
      } catch (e) {
        console.error("Failed to parse template header", e);
        // Fallback to free text
        return { templateId: null, fields: {}, remainder: description };
      }
    }

    // No header found, treat as free text string
    return { templateId: null, fields: {}, remainder: description };
  }

  // 3. Fallback for null/undefined
  return { templateId: null, fields: {}, remainder: "" };
};

/**
 * Serializes the template data into a single string for storage.
 * The 'remainder' (usually the rich text explanation) follows the header.
 */
export const serializeDescription = (templateId: string, fields: Record<string, any>, defaultKey: string): string => {
  // Separate the default key (explanation) from the rest of the fields
  const { [defaultKey]: explanation, ...otherFields } = fields;
  
  const metadata = {
    id: templateId,
    fields: otherFields
  };

  const header = `${HEADER_START}
${JSON.stringify(metadata, null, 2)}
${HEADER_END}`;

  // Process explanation: if it's an object (RichText), stringify it. 
  // If string, keep as is.
  let remainderStr = "";
  if (typeof explanation === 'object' && explanation !== null) {
      remainderStr = JSON.stringify(explanation);
  } else if (explanation !== undefined && explanation !== null) {
      remainderStr = String(explanation);
  }

  return `${header}

${remainderStr}`;
};

/**
 * Recursively extracts plain text from a Tiptap JSON object.
 */
export const extractTextFromTipTap = (node: any): string => {
  if (!node) return '';
  if (typeof node === 'string') return node;
  
  if (node.type === 'text' && node.text) {
    return node.text;
  }

  if (node.content && Array.isArray(node.content)) {
    return node.content.map((child: any) => extractTextFromTipTap(child)).join('\n');
  }

  return '';
};

/**
 * Maps fields when switching templates.
 * 1. Matches exact IDs.
 * 2. Matches by Label Synonyms (basic).
 * 3. Moves unmapped content to the new default key.
 */
export const mapFieldsToNewTemplate = (
  oldFields: Record<string, any>,
  oldTemplateId: string | null,
  newTemplateId: string,
  oldRemainder: any
): Record<string, any> => {
  const newTemplate = TEMPLATES.find(t => t.id === newTemplateId);
  if (!newTemplate) return {};

  const newFields: Record<string, any> = {};
  const unmappedValues: string[] = [];

  // If coming from No Template, everything is in oldRemainder
  if (!oldTemplateId) {
    const defaultKeyDef = newTemplate.keys.find(k => k.id === newTemplate.defaultExplanationKey);
    let val = oldRemainder;
    
    // If target is NOT richtext, but value is an object, extract text
    if (defaultKeyDef && defaultKeyDef.type !== 'richtext' && typeof val === 'object' && val !== null) {
        val = extractTextFromTipTap(val);
    }

    newFields[newTemplate.defaultExplanationKey] = val;
    return newFields;
  }

  // Merge oldRemainder into oldFields for mapping purposes (temporarily)
  // We need to know which key 'oldRemainder' belonged to in the OLD template.
  const oldTemplate = TEMPLATES.find(t => t.id === oldTemplateId);
  const sourceFields = { ...oldFields };
  if (oldTemplate) {
      sourceFields[oldTemplate.defaultExplanationKey] = oldRemainder;
  } else {
      // Should not happen if oldTemplateId exists, but safe fallback
      const textVal = (typeof oldRemainder === 'object') ? extractTextFromTipTap(oldRemainder) : String(oldRemainder);
      unmappedValues.push(textVal);
  }

  // Perform Mapping
  newTemplate.keys.forEach(newKey => {
    // 1. Exact ID Match
    if (sourceFields[newKey.id] !== undefined) {
      newFields[newKey.id] = sourceFields[newKey.id];
      delete sourceFields[newKey.id];
      return;
    }

    // 2. Simple Label Synonym Match (e.g., summary <-> description <-> notes <-> explanation)
    const synonyms = ['summary', 'description', 'notes', 'explanation', 'background', 'context'];
    const titleSynonyms = ['title', 'topic', 'subject'];

    // Check main body synonyms
    if (synonyms.includes(newKey.id)) {
        const foundSynonym = synonyms.find(s => sourceFields[s] !== undefined);
        if (foundSynonym) {
            let val = sourceFields[foundSynonym];
            if (newKey.type !== 'richtext' && typeof val === 'object' && val !== null) {
                val = extractTextFromTipTap(val);
            }
            newFields[newKey.id] = val;
            delete sourceFields[foundSynonym];
            return;
        }
    }

    // Check title/topic synonyms
    if (titleSynonyms.includes(newKey.id)) {
        const foundSynonym = titleSynonyms.find(s => sourceFields[s] !== undefined);
        if (foundSynonym) {
             let val = sourceFields[foundSynonym];
             if (newKey.type !== 'richtext' && typeof val === 'object' && val !== null) {
                val = extractTextFromTipTap(val);
             }
             newFields[newKey.id] = val;
             delete sourceFields[foundSynonym];
             return;
        }
    }
  });

  // Collect unmapped data to append to the new default explanation
  Object.keys(sourceFields).forEach(key => {
     const val = sourceFields[key];
     if (val) {
         const strVal = (typeof val === 'object') ? extractTextFromTipTap(val) : String(val);
         // Nicer formatting: "KEY: Value" (Uppercase key)
         unmappedValues.push(`${key.toUpperCase()}: ${strVal}`);
     }
  });

  // Merge into new Default Key
  const currentDefaultVal = newFields[newTemplate.defaultExplanationKey];
  
  if (unmappedValues.length > 0) {
      const extraText = unmappedValues.join('\n\n');
      if (!currentDefaultVal) {
          newFields[newTemplate.defaultExplanationKey] = extraText; // Simple string
      } else if (typeof currentDefaultVal === 'string') {
          newFields[newTemplate.defaultExplanationKey] = currentDefaultVal + '\n\n' + extraText;
      } else {
          // Target is RichText (Object).
          // We need to append the unmapped text as a new paragraph.
          if (currentDefaultVal && currentDefaultVal.type === 'doc' && Array.isArray(currentDefaultVal.content)) {
              // Create a paragraph node for the extra text
              // Note: Tiptap schema usually expects "paragraph" type with "content" array of text nodes.
              const newParagraph = {
                  type: 'paragraph',
                  content: [{ type: 'text', text: extraText }]
              };
              
              // We must clone appropriately to avoid mutation if referenced elsewhere (shallow copy of content array is min safe)
              newFields[newTemplate.defaultExplanationKey] = {
                  ...currentDefaultVal,
                  content: [...currentDefaultVal.content, newParagraph]
              };
          } else if (!currentDefaultVal) {
              // Create new doc if empty
              newFields[newTemplate.defaultExplanationKey] = {
                  type: 'doc',
                  content: [
                      {
                          type: 'paragraph',
                          content: [{ type: 'text', text: extraText }]
                      }
                  ]
              };
          }
      }
  }

  return newFields;
};
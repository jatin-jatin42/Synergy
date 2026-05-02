import { Plus, Trash2 } from 'lucide-react'; 

interface Field {
  key: string;
  value: string;
}

interface Props {
  fields: Field[];
  onChange: (fields: Field[]) => void;
  readOnly?: boolean;
}

const PRESET_FIELDS: { value: string; label: string }[] = [
  { value: 'project', label: 'Project' },
  { value: 'author', label: 'Author' },
  { value: 'pr', label: 'PR' },
];

const TaskSpecificFieldEditor = ({ fields, onChange, readOnly = false }: Props) => {
  
  const handleAdd = () => {
    onChange([...fields, { key: '', value: '' }]);
  };

  const handlePresetAdd = (presetValue: string) => {
    if (!presetValue) return;

    const preset = PRESET_FIELDS.find(p => p.value === presetValue);
    if (!preset) return;

    // Avoid adding duplicate keys (case-insensitive)
    const exists = fields.some(f => f.key.trim().toLowerCase() === preset.label.trim().toLowerCase());
    if (exists) return;

    onChange([...fields, { key: preset.label, value: '' }]);
  };

  const handleRemove = (index: number) => {
    const newFields = [...fields];
    newFields.splice(index, 1);
    onChange(newFields);
  };

  const handleChange = (index: number, field: 'key' | 'value', text: string) => {
    const newFields = [...fields];
    newFields[index][field] = text;
    onChange(newFields);
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center gap-3">
        <label className="block text-xs font-semibold text-gray-500 uppercase">
          Task Specific Fields
        </label>
        {!readOnly && (
          <div className="flex items-center gap-2">
            <select
              className="text-[11px] border-gray-300 rounded-md bg-white text-gray-700 px-2 py-1 focus:border-gray-400 focus:outline-none focus:ring-0"
              defaultValue=""
              onChange={(e) => {
                handlePresetAdd(e.target.value);
                e.target.value = '';
              }}
            >
              <option value="">Add preset…</option>
              {PRESET_FIELDS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAdd}
              className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
            >
              <Plus size={14} /> Add field
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        {fields.map((field, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Field Name (e.g. Ticket ID)"
              className="flex-1 text-sm border-gray-300 rounded-md placeholder:text-gray-400 focus:border-gray-400 focus:outline-none focus:ring-0"
              value={field.key}
              onChange={(e) => handleChange(index, 'key', e.target.value)}
              disabled={readOnly}
            />
            <span className="text-gray-400">:</span>
            <input
              type="text"
              placeholder="Value"
              className="flex-1 text-sm border-gray-300 rounded-md placeholder:text-gray-400 focus:border-gray-400 focus:outline-none focus:ring-0"
              value={field.value}
              onChange={(e) => handleChange(index, 'value', e.target.value)}
              disabled={readOnly}
            />
            {!readOnly && (
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="text-gray-400 hover:text-red-500 p-1"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
        {fields.length === 0 && (
          <p className="text-xs text-gray-400 italic">No specific fields added.</p>
        )}
      </div>
    </div>
  );
};

export default TaskSpecificFieldEditor;
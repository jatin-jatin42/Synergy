import type { CustomFieldDefinition } from '@/types/project.types';

interface Props {
  definition: CustomFieldDefinition;
  value: any;
  onChange: (val: any) => void;
}

const CustomFieldInput = ({ definition, value, onChange }: Props) => {
  const baseClass = "w-full text-sm border-gray-300 rounded-md focus:border-gray-400 focus:outline-none focus:ring-0";

  switch (definition.type) {
    case 'TEXT':
    case 'NUMBER':
      return (
        <input
          type={definition.type === 'NUMBER' ? 'number' : 'text'}
          className={baseClass}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${definition.name.toLowerCase()}`}
        />
      );

    case 'DROPDOWN':
      return (
        <select
          className={baseClass}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select...</option>
          {definition.options?.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );

    case 'DATE':
      return (
        <input
          type="date"
          className={baseClass}
          value={value ? new Date(value).toISOString().split('T')[0] : ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case 'CHECKBOX':
      return (
        <div className="flex items-center h-full">
           <input
            type="checkbox"
            className="h-4 w-4 text-blue-600 border-gray-300 rounded "
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />
        </div>
      );

    default:
      return <div className="text-xs text-red-500">Unsupported field type</div>;
  }
};

export default CustomFieldInput;
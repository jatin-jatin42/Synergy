import { useState } from 'react';
import { uploadFile } from '@/services/upload.service';
import { Paperclip, X, FileText, Loader2 } from 'lucide-react';

interface AttachmentUploadProps {
  attachments: string[];
  onChange: (urls: string[]) => void;
  readOnly?: boolean;
}

const AttachmentUpload = ({ attachments, onChange, readOnly = false }: AttachmentUploadProps) => {
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      try {
        const url = await uploadFile(e.target.files[0]);
        onChange([...attachments, url]); // Add new URL to list
      } catch (error) {
        console.error("Failed to upload file", error);
        alert("Failed to upload file");
      } finally {
        setIsUploading(false);
      }
    }
  };

  const removeAttachment = (indexToRemove: number) => {
    onChange(attachments.filter((_, index) => index !== indexToRemove));
  };

  const getFileName = (url: string) => {
    return url.split('/').pop() || 'File';
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-gray-500 uppercase">Attachments</label>
        {!readOnly && (
          <label className="cursor-pointer text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
            {isUploading ? <Loader2 className="animate-spin w-3 h-3" /> : <Paperclip className="w-3 h-3" />}
            Add File
            <input type="file" className="hidden" onChange={handleUpload} />
          </label>
        )}
      </div>

      {attachments.length === 0 && readOnly && (
        <p className="text-sm text-gray-400 italic">No attachments</p>
      )}

      {attachments.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {attachments.map((url, index) => (
            <div key={index} className="flex items-center p-2 border border-gray-200 rounded-md bg-gray-50 text-sm group">
              <FileText className="w-4 h-4 text-gray-500 mr-2 shrink-0" />
              <a href={url} target="_blank" rel="noopener noreferrer" className="truncate flex-1 text-gray-700 hover:text-blue-600 hover:underline" title={getFileName(url)}>
                {getFileName(url)}
              </a>
              {!readOnly && (
                <button 
                  type="button" 
                  onClick={() => removeAttachment(index)}
                  className="ml-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AttachmentUpload;
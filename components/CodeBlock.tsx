
import React from 'react';

interface CodeBlockProps {
  code: string;
  language?: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code, language }) => {
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    alert('代码已复制到剪贴板');
  };

  return (
    <div className="my-4 rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-100 border-b border-gray-200">
        <span className="text-xs font-semibold text-gray-500 uppercase">{language || 'code'}</span>
        <button 
          onClick={handleCopy}
          className="text-xs text-blue-600 hover:text-blue-800 font-medium"
        >
          复制
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-sm font-mono text-gray-800 whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export default CodeBlock;

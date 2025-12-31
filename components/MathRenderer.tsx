
import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface MathRendererProps {
  content: string;
}

const MathRenderer: React.FC<MathRendererProps> = ({ content }) => {
  return (
    <div className="prose prose-slate max-w-none prose-headings:text-indigo-900 prose-strong:text-indigo-700">
      <ReactMarkdown 
        remarkPlugins={[remarkMath]} 
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({node, ...props}) => <h1 className="text-3xl font-bold border-b pb-2 mb-4" {...props} />,
          h2: ({node, ...props}) => <h2 className="text-2xl font-semibold mt-8 mb-3" {...props} />,
          h3: ({node, ...props}) => <h3 className="text-xl font-medium mt-6 mb-2" {...props} />,
          p: ({node, ...props}) => <p className="mb-4 leading-relaxed" {...props} />,
          ul: ({node, ...props}) => <ul className="list-disc ml-6 mb-4" {...props} />,
          ol: ({node, ...props}) => <ol className="list-decimal ml-6 mb-4" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MathRenderer;

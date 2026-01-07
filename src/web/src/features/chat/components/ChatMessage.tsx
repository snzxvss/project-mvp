// Componente de mensaje individual del chat

import { User, Bot, Clock, Wrench } from 'lucide-react';
import type { ChatMessage as ChatMessageType } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface Props {
  message: ChatMessageType;
}

export function ChatMessage({ message }: Props) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div
        className={`
          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
          ${isUser
            ? 'bg-blue-600 text-white'
            : 'bg-gray-100 text-gray-600'}
        `}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      {/* Content */}
      <div className={`flex flex-col max-w-[70%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`
            px-4 py-3 rounded-xl
            ${isUser
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-800 border border-gray-200'}
          `}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>

          {/* Tools used */}
          {message.toolsUsed && message.toolsUsed.length > 0 && (
            <div className={`mt-2 pt-2 border-t flex flex-wrap gap-1 items-center text-xs ${isUser ? 'border-blue-500/30' : 'border-gray-200'}`}>
              <Wrench className={`h-3 w-3 ${isUser ? 'text-blue-200' : 'text-gray-400'}`} />
              {message.toolsUsed.map((tool, i) => (
                <span
                  key={i}
                  className={`px-1.5 py-0.5 rounded ${
                    isUser
                      ? 'bg-blue-500/30 text-blue-100'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {tool}
                </span>
              ))}
            </div>
          )}

          {/* Timestamp - dentro de la burbuja */}
          <div
            className={`mt-1.5 flex items-center gap-1 text-xs ${isUser ? 'text-blue-200' : 'text-gray-400'}`}
          >
            <Clock className="h-3 w-3" />
            {formatDistanceToNow(new Date(message.timestamp), {
              addSuffix: true,
              locale: es,
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

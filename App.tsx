
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Message, ChatSession, CommonQuestion } from './types';
import { SUGGESTED_QUESTIONS, generateMemoryId, BASE_URL } from './constants';
import MessageItem from './components/MessageItem';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [suggested, setSuggested] = useState<CommonQuestion[]>([]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Initialize first session and random questions
  useEffect(() => {
    refreshQuestions();
    const id = generateMemoryId();
    const initialSession: ChatSession = {
      id,
      title: '新会话',
      messages: [],
      createdAt: Date.now()
    };
    setSessions([initialSession]);
    setCurrentSessionId(id);
  }, []);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions]);

  const refreshQuestions = () => {
    const shuffled = [...SUGGESTED_QUESTIONS].sort(() => 0.5 - Math.random());
    setSuggested(shuffled.slice(0, 4));
  };

  const currentSession = sessions.find(s => s.id === currentSessionId);

  const startNewChat = () => {
    const id = generateMemoryId();
    const newSession: ChatSession = {
      id,
      title: '新会话',
      messages: [],
      createdAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(id);
    refreshQuestions();
  };

  const switchSession = (id: number) => {
    setCurrentSessionId(id);
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      setIsStreaming(false);
    }
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || !currentSessionId || isStreaming) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    // Update session with user message and update title if it's the first message
    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        const title = s.messages.length === 0 ? text.slice(0, 15) : s.title;
        return { ...s, title, messages: [...s.messages, userMessage] };
      }
      return s;
    }));

    setInputText('');
    setIsStreaming(true);

    const assistantMessageId = (Date.now() + 1).toString();
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now()
    };

    // Add empty assistant message that will be filled by SSE
    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        return { ...s, messages: [...s.messages, assistantMessage] };
      }
      return s;
    }));

    // SSE Call
    const url = new URL(`${BASE_URL}/ai/chat`);
    url.searchParams.append('memoryId', currentSessionId.toString());
    url.searchParams.append('message', text);

    const eventSource = new EventSource(url.toString());
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (event) => {
      const chunk = event.data;
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          const newMessages = s.messages.map(m => {
            if (m.id === assistantMessageId) {
              return { ...m, content: m.content + chunk };
            }
            return m;
          });
          return { ...s, messages: newMessages };
        }
        return s;
      }));
    };

    eventSource.onerror = (err) => {
      console.error('SSE Error:', err);
      eventSource.close();
      setIsStreaming(false);
    };

    // Custom logic to handle "completion" if backend doesn't send a specific "done" event
    // Usually EventSource stays open until server closes it or client closes it.
    // If the backend is using Flux and the stream ends, it might trigger onerror with a closed state.
  };

  const handleSuggestionClick = (question: string) => {
    sendMessage(question);
  };

  const deleteSession = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = sessions.filter(s => s.id !== id);
    setSessions(filtered);
    if (currentSessionId === id) {
      if (filtered.length > 0) {
        setCurrentSessionId(filtered[0].id);
      } else {
        startNewChat();
      }
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col hidden md:flex">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h1 className="font-bold text-xl text-blue-600 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></svg>
            CodeHelper
          </h1>
          <button 
            onClick={startNewChat}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
            title="新建对话"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.map(s => (
            <div 
              key={s.id}
              onClick={() => switchSession(s.id)}
              className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                currentSessionId === s.id 
                  ? 'bg-blue-50 text-blue-700 font-medium border border-blue-100' 
                  : 'hover:bg-gray-50 text-gray-600'
              }`}
            >
              <div className="flex items-center gap-3 truncate">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 opacity-50 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                <span className="truncate text-sm">{s.title}</span>
              </div>
              <button 
                onClick={(e) => deleteSession(s.id, e)}
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 rounded transition-opacity"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-100">
          <div className="text-xs text-gray-400">ID: {currentSessionId}</div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-white shadow-xl">
        {/* Header */}
        <header className="h-16 border-b border-gray-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="md:hidden p-2 hover:bg-gray-100 rounded-lg cursor-pointer" onClick={() => alert('移动端侧边栏待集成')}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
            </div>
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center border border-blue-200">
              <img src="https://api.dicebear.com/7.x/bottts/svg?seed=Felix" alt="bot" className="w-full h-full" />
            </div>
            <div>
              <h2 className="font-semibold text-sm">编程求职助手</h2>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">在线</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="text-gray-400 hover:text-gray-600 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </button>
          </div>
        </header>

        {/* Message Viewport */}
        <div className="flex-1 overflow-y-auto px-4 md:px-10 py-8 space-y-2">
          {currentSession?.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center border border-blue-100 rotate-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="m13 8-3 3 3 3"/><path d="M17 11h-7"/></svg>
              </div>
              <div className="text-center">
                <h3 className="text-2xl font-bold mb-2">你好！我是你的 AI 编程助手</h3>
                <p className="text-gray-500">你可以问我关于 Java, Python, React 或者求职面试的任何问题。</p>
              </div>
              
              <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
                {suggested.map(q => (
                  <button
                    key={q.id}
                    onClick={() => handleSuggestionClick(q.text)}
                    className="p-4 bg-white border border-gray-100 rounded-2xl text-left text-sm hover:border-blue-400 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700 group-hover:text-blue-600 transition-colors">{q.text}</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-300 group-hover:text-blue-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                    </div>
                  </button>
                ))}
              </div>

              <button 
                onClick={refreshQuestions}
                className="flex items-center gap-2 text-sm text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-full transition-colors font-medium"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                换一批
              </button>
            </div>
          ) : (
            currentSession?.messages.map((m) => (
              <MessageItem key={m.id} message={m} />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-white border-t border-gray-100">
          <div className="max-w-4xl mx-auto relative group">
            <div className={`absolute inset-0 bg-blue-400 rounded-3xl blur-xl opacity-0 group-focus-within:opacity-10 transition-opacity pointer-events-none`}></div>
            <div className="relative flex items-end gap-3 p-2 bg-gray-50 rounded-2xl border border-gray-200 focus-within:border-blue-500 focus-within:bg-white transition-all shadow-sm">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(inputText);
                  }
                }}
                placeholder="在此输入您的问题... (Shift + Enter 换行)"
                rows={1}
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-3 px-3 resize-none max-h-32 min-h-[44px]"
                style={{ height: 'auto' }}
              />
              <button
                onClick={() => sendMessage(inputText)}
                disabled={!inputText.trim() || isStreaming}
                className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all ${
                  !inputText.trim() || isStreaming
                    ? 'bg-gray-200 text-gray-400'
                    : 'bg-blue-600 text-white shadow-lg shadow-blue-200 hover:scale-105 active:scale-95'
                }`}
              >
                {isStreaming ? (
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                )}
              </button>
            </div>
            <p className="mt-2 text-[10px] text-gray-400 text-center">
              AI 生成的内容仅供参考，请结合实际场景应用。
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;

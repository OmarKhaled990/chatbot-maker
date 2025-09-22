import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { chatAPI, projectsAPI, filesAPI } from '../services/api';
import { 
  Send, 
  Bot, 
  User, 
  ArrowLeft,
  Trash2,
  Loader2,
  Upload,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

function Chat() {
  const { projectId, sessionId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const { data: project } = useQuery(
    ['project', projectId],
    () => projectsAPI.getById(projectId).then(res => res.data.project),
    {
      enabled: !!projectId
    }
  );

  const { data: session, isLoading: sessionLoading } = useQuery(
    ['session', sessionId],
    () => chatAPI.getSession(sessionId).then(res => res.data.session),
    {
      enabled: !!sessionId,
      onError: () => {
        toast.error('Failed to load chat session');
        navigate(`/project/${projectId}`);
      }
    }
  );

  const sendMessageMutation = useMutation(
    ({ sessionId, message }) => chatAPI.sendMessage(sessionId, message),
    {
      onMutate: async ({ message }) => {
        // Cancel any outgoing refetches
        await queryClient.cancelQueries(['session', sessionId]);
        
        // Snapshot the previous value
        const previousSession = queryClient.getQueryData(['session', sessionId]);
        
        // Optimistically update to the new value
        queryClient.setQueryData(['session', sessionId], (old) => {
          if (!old) return old;
          return {
            ...old,
            messages: [
              ...old.messages,
              {
                id: `temp-${Date.now()}`,
                role: 'user',
                content: message,
                created_at: new Date().toISOString()
              }
            ]
          };
        });
        
        return { previousSession };
      },
      onSuccess: () => {
        queryClient.invalidateQueries(['session', sessionId]);
        setIsTyping(false);
      },
      onError: (error, variables, context) => {
        // Revert to previous value on error
        if (context?.previousSession) {
          queryClient.setQueryData(['session', sessionId], context.previousSession);
        }
        setIsTyping(false);
        toast.error(error.response?.data?.message || 'Failed to send message');
      }
    }
  );

  const deleteSessionMutation = useMutation(
    () => chatAPI.deleteSession(sessionId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['sessions', projectId]);
        toast.success('Chat session deleted');
        navigate(`/project/${projectId}`);
      },
      onError: () => {
        toast.error('Failed to delete chat session');
      }
    }
  );

  const uploadFileMutation = useMutation(
    (file) => filesAPI.upload(projectId, file),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['project', projectId]);
        setSelectedFile(null);
        setShowFileUpload(false);
        toast.success('File uploaded successfully');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to upload file');
      }
    }
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || sendMessageMutation.isLoading) return;

    const messageText = message.trim();
    setMessage('');
    setIsTyping(true);

    try {
      await sendMessageMutation.mutateAsync({
        sessionId,
        message: messageText
      });
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  const handleDeleteSession = () => {
    if (window.confirm('Are you sure you want to delete this chat session?')) {
      deleteSessionMutation.mutate();
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleFileUpload = () => {
    if (selectedFile) {
      uploadFileMutation.mutate(selectedFile);
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (sessionLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!session || !project) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Chat session not found</p>
        <button
          onClick={() => navigate(`/project/${projectId}`)}
          className="btn btn-primary btn-md mt-4"
        >
          Back to Project
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Chat Header */}
      <div className="card mb-4">
        <div className="card-content py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(`/project/${projectId}`)}
                className="text-gray-400 hover:text-gray-600"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {session.title}
                </h1>
                <p className="text-sm text-gray-500">
                  {project.name} • {project.settings.model}
                </p>
              </div>
            </div>
            <button
              onClick={handleDeleteSession}
              className="text-red-600 hover:text-red-800"
              disabled={deleteSessionMutation.isLoading}
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="card flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {session.messages && session.messages.length > 0 ? (
            session.messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`flex items-start space-x-3 max-w-3xl ${
                    msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                  }`}
                >
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>
                  <div
                    className={`rounded-lg px-4 py-2 ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {msg.metadata && (
                      <p className="text-xs opacity-70 mt-1">
                        {msg.metadata.tokens} tokens • {msg.metadata.model}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <Bot className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Start a conversation
              </h3>
              <p className="text-gray-500">
                Send a message to begin chatting with your AI assistant.
              </p>
            </div>
          )}
          
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex items-start space-x-3 max-w-3xl">
                <div className="h-8 w-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-gray-100 rounded-lg px-4 py-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="border-t p-4">
          {/* File Upload Area */}
          {showFileUpload && (
            <div className="mb-4 p-4 border-2 border-dashed border-gray-300 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    className="hidden"
                    accept=".txt,.md,.json,.xml,.js,.py,.html,.css"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-outline btn-sm"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Choose File
                  </button>
                  {selectedFile && (
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600">{selectedFile.name}</span>
                      <button
                        onClick={removeSelectedFile}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handleFileUpload}
                    disabled={!selectedFile || uploadFileMutation.isLoading}
                    className="btn btn-primary btn-sm"
                  >
                    {uploadFileMutation.isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Upload'
                    )}
                  </button>
                  <button
                    onClick={() => setShowFileUpload(false)}
                    className="btn btn-outline btn-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="flex space-x-4">
            <div className="flex-1">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                className="input w-full resize-none"
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
                disabled={false}
              />
            </div>
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => setShowFileUpload(!showFileUpload)}
                className="btn btn-outline btn-md px-4"
                title="Upload file"
              >
                <Upload className="h-4 w-4" />
              </button>
              <button
                type="submit"
                disabled={!message.trim() || sendMessageMutation.isLoading}
                className="btn btn-primary btn-md px-4"
              >
                {sendMessageMutation.isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Chat;


import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { projectsAPI, chatAPI, filesAPI } from '../services/api';
import { 
  MessageSquare, 
  Upload, 
  FileText, 
  Trash2, 
  Plus,
  Bot,
  Settings,
  Calendar,
  Clock
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProjectModal from '../components/ProjectModal';

function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);

  const { data: project, isLoading: projectLoading } = useQuery(
    ['project', id],
    () => projectsAPI.getById(id).then(res => res.data.project),
    {
      onError: (error) => {
        toast.error('Failed to load project');
        navigate('/dashboard');
      }
    }
  );

  const { data: sessions, isLoading: sessionsLoading } = useQuery(
    ['sessions', id],
    () => projectsAPI.getSessions(id).then(res => res.data.sessions),
    {
      enabled: !!project
    }
  );

  const { data: files, isLoading: filesLoading } = useQuery(
    ['files', id],
    () => filesAPI.getByProject(id).then(res => res.data.files),
    {
      enabled: !!project
    }
  );

  const createSessionMutation = useMutation(
    (data) => chatAPI.createSession(data),
    {
      onSuccess: (response) => {
        const session = response.data.session;
        queryClient.invalidateQueries(['sessions', id]);
        navigate(`/chat/${id}/${session._id}`);
      },
      onError: () => {
        toast.error('Failed to create chat session');
      }
    }
  );

  const deleteSessionMutation = useMutation(
    (sessionId) => chatAPI.deleteSession(sessionId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['sessions', id]);
        toast.success('Chat session deleted');
      },
      onError: () => {
        toast.error('Failed to delete chat session');
      }
    }
  );

  const uploadFileMutation = useMutation(
    ({ projectId, file }) => filesAPI.upload(projectId, file),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['files', id]);
        toast.success('File uploaded successfully');
        setShowFileUpload(false);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to upload file');
      }
    }
  );

  const deleteFileMutation = useMutation(
    ({ projectId, fileId }) => filesAPI.delete(projectId, fileId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['files', id]);
        toast.success('File deleted successfully');
      },
      onError: () => {
        toast.error('Failed to delete file');
      }
    }
  );

  const handleCreateSession = () => {
    createSessionMutation.mutate({ projectId: id });
  };

  const handleDeleteSession = (sessionId) => {
    if (window.confirm('Are you sure you want to delete this chat session?')) {
      deleteSessionMutation.mutate(sessionId);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      uploadFileMutation.mutate({ projectId: id, file });
    }
  };

  const handleDeleteFile = (fileId) => {
    if (window.confirm('Are you sure you want to delete this file?')) {
      deleteFileMutation.mutate({ projectId: id, fileId });
    }
  };

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Project not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Project Header */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <Bot className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
                {project.description && (
                  <p className="text-gray-600 mt-1">{project.description}</p>
                )}
                <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                  <div className="flex items-center">
                    <Settings className="h-4 w-4 mr-1" />
                    {project.settings.model}
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    Created {new Date(project.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowProjectModal(true)}
              className="btn btn-outline btn-sm"
            >
              <Settings className="h-4 w-4 mr-2" />
              Edit Settings
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={handleCreateSession}
          disabled={createSessionMutation.isLoading}
          className="card hover:shadow-lg transition-shadow cursor-pointer"
        >
          <div className="card-content text-center">
            <MessageSquare className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <h3 className="font-semibold text-gray-900">New Chat</h3>
            <p className="text-sm text-gray-500">Start a new conversation</p>
          </div>
        </button>

        <label className="card hover:shadow-lg transition-shadow cursor-pointer">
          <div className="card-content text-center">
            <Upload className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <h3 className="font-semibold text-gray-900">Upload File</h3>
            <p className="text-sm text-gray-500">Add files to your project</p>
            <input
              type="file"
              onChange={handleFileUpload}
              className="hidden"
              accept=".txt,.pdf,.csv,.json,.md,.docx,.xlsx,.pptx"
            />
          </div>
        </label>

        <div className="card">
          <div className="card-content text-center">
            <FileText className="h-8 w-8 text-purple-600 mx-auto mb-2" />
            <h3 className="font-semibold text-gray-900">Files</h3>
            <p className="text-sm text-gray-500">
              {filesLoading ? 'Loading...' : `${files?.length || 0} files`}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chat Sessions */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Recent Chats</h2>
          </div>
          <div className="card-content">
            {sessionsLoading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : sessions && sessions.length > 0 ? (
              <div className="space-y-2">
                {sessions.slice(0, 5).map((session) => (
                  <div
                    key={session._id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center space-x-3">
                      <MessageSquare className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-900">{session.title}</p>
                        <p className="text-sm text-gray-500">
                          {session.messages.length} messages
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => navigate(`/chat/${id}/${session._id}`)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Open
                      </button>
                      <button
                        onClick={() => handleDeleteSession(session._id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No chat sessions yet</p>
                <button
                  onClick={handleCreateSession}
                  className="btn btn-primary btn-sm mt-2"
                >
                  Start First Chat
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Files */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Files</h2>
          </div>
          <div className="card-content">
            {filesLoading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : files && files.length > 0 ? (
              <div className="space-y-2">
                {files.map((file) => (
                  <div
                    key={file.fileId}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-900">{file.filename}</p>
                        <p className="text-sm text-gray-500">
                          Uploaded {new Date(file.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteFile(file.fileId)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No files uploaded yet</p>
                <label className="btn btn-primary btn-sm mt-2 cursor-pointer">
                  Upload First File
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".txt,.pdf,.csv,.json,.md,.docx,.xlsx,.pptx"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Project Modal */}
      {showProjectModal && (
        <ProjectModal
          project={project}
          onClose={() => setShowProjectModal(false)}
        />
      )}
    </div>
  );
}

export default ProjectDetail;


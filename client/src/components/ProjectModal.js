import React from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from 'react-query';
import { projectsAPI } from '../services/api';
import { X, Bot, Settings } from 'lucide-react';
import toast from 'react-hot-toast';

function ProjectModal({ project, onClose }) {
  const queryClient = useQueryClient();
  const isEditing = !!project;

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    defaultValues: project ? {
      name: project.name,
      description: project.description || '',
      model: project.settings.model,
      temperature: project.settings.temperature,
      maxTokens: project.settings.maxTokens,
      systemPrompt: project.settings.systemPrompt
    } : {
      name: '',
      description: '',
      model: 'gpt-3.5-turbo',
      temperature: 0.7,
      maxTokens: 1000,
      systemPrompt: 'You are a helpful AI assistant.'
    }
  });

  const createMutation = useMutation(
    (data) => projectsAPI.create(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('projects');
        toast.success('Project created successfully');
        onClose();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to create project');
      }
    }
  );

  const updateMutation = useMutation(
    (data) => projectsAPI.update(project._id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('projects');
        toast.success('Project updated successfully');
        onClose();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update project');
      }
    }
  );

  const onSubmit = (data) => {
    const projectData = {
      name: data.name,
      description: data.description,
      settings: {
        model: data.model,
        temperature: parseFloat(data.temperature),
        maxTokens: parseInt(data.maxTokens),
        systemPrompt: data.systemPrompt
      }
    };

    if (isEditing) {
      updateMutation.mutate(projectData);
    } else {
      createMutation.mutate(projectData);
    }
  };

  const isLoading = createMutation.isLoading || updateMutation.isLoading;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={onClose} />
        
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full">
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
                <Bot className="h-5 w-5 text-blue-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">
                {isEditing ? 'Edit Project' : 'Create New Project'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-900">Basic Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Project Name *
                </label>
                <input
                  {...register('name', {
                    required: 'Project name is required',
                    maxLength: {
                      value: 100,
                      message: 'Name must be less than 100 characters'
                    }
                  })}
                  type="text"
                  className="input w-full"
                  placeholder="Enter project name"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  {...register('description', {
                    maxLength: {
                      value: 500,
                      message: 'Description must be less than 500 characters'
                    }
                  })}
                  rows={3}
                  className="input w-full resize-none"
                  placeholder="Enter project description (optional)"
                />
                {errors.description && (
                  <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
                )}
              </div>
            </div>

            {/* AI Settings */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Settings className="h-5 w-5 text-gray-400" />
                <h3 className="text-sm font-medium text-gray-900">AI Settings</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Model
                  </label>
                  <select
                    {...register('model')}
                    className="input w-full"
                  >
                    <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                    <option value="gpt-4">GPT-4</option>
                    <option value="gpt-4-turbo-preview">GPT-4 Turbo Preview</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Temperature
                  </label>
                  <input
                    {...register('temperature', {
                      min: { value: 0, message: 'Temperature must be at least 0' },
                      max: { value: 2, message: 'Temperature must be at most 2' }
                    })}
                    type="number"
                    step="0.1"
                    min="0"
                    max="2"
                    className="input w-full"
                  />
                  {errors.temperature && (
                    <p className="mt-1 text-sm text-red-600">{errors.temperature.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Tokens
                  </label>
                  <input
                    {...register('maxTokens', {
                      min: { value: 1, message: 'Max tokens must be at least 1' },
                      max: { value: 4000, message: 'Max tokens must be at most 4000' }
                    })}
                    type="number"
                    min="1"
                    max="4000"
                    className="input w-full"
                  />
                  {errors.maxTokens && (
                    <p className="mt-1 text-sm text-red-600">{errors.maxTokens.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  System Prompt
                </label>
                <textarea
                  {...register('systemPrompt', {
                    maxLength: {
                      value: 2000,
                      message: 'System prompt must be less than 2000 characters'
                    }
                  })}
                  rows={4}
                  className="input w-full resize-none"
                  placeholder="Enter the system prompt for the AI assistant"
                />
                {errors.systemPrompt && (
                  <p className="mt-1 text-sm text-red-600">{errors.systemPrompt.message}</p>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-outline btn-md"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-md"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : null}
                {isEditing ? 'Update Project' : 'Create Project'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ProjectModal;


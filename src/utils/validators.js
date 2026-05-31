const validateRegistration = (data) => {
  const errors = [];

  if (!data.username || data.username.length < 3 || data.username.length > 30) {
    errors.push('Username must be between 3 and 30 characters');
  }

  if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.push('Valid email is required');
  }

  if (!data.password || data.password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  if (!data.firstName || data.firstName.trim().length === 0) {
    errors.push('First name is required');
  }

  if (!data.lastName || data.lastName.trim().length === 0) {
    errors.push('Last name is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validatePost = (data) => {
  const errors = [];

  if (!data.content || data.content.trim().length === 0) {
    errors.push('Post content is required');
  }

  if (data.content && data.content.length > 5000) {
    errors.push('Post content must not exceed 5000 characters');
  }

  if (data.visibility && !['public', 'friends', 'private', 'custom'].includes(data.visibility)) {
    errors.push('Invalid visibility setting');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateComment = (data) => {
  const errors = [];

  if (!data.content || data.content.trim().length === 0) {
    errors.push('Comment content is required');
  }

  if (data.content && data.content.length > 1000) {
    errors.push('Comment must not exceed 1000 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateMessage = (data) => {
  const errors = [];

  if (!data.content && (!data.media || data.media.length === 0)) {
    errors.push('Message must have content or media');
  }

  if (data.content && data.content.length > 2000) {
    errors.push('Message must not exceed 2000 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateGroup = (data) => {
  const errors = [];

  if (!data.name || data.name.trim().length === 0) {
    errors.push('Group name is required');
  }

  if (data.name && data.name.length > 100) {
    errors.push('Group name must not exceed 100 characters');
  }

  if (data.description && data.description.length > 1000) {
    errors.push('Group description must not exceed 1000 characters');
  }

  if (data.privacy && !['public', 'private', 'secret'].includes(data.privacy)) {
    errors.push('Invalid privacy setting');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  validateRegistration,
  validatePost,
  validateComment,
  validateMessage,
  validateGroup
};

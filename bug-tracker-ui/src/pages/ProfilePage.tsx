import { FormEvent, useEffect, useState } from 'react';
import { useGetProfileQuery, useUpdateProfileMutation } from '../api/profileApi';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import { FeedbackMessage } from '../types';
import { getApiErrorMessage } from '../utils/errorHelpers';

const isValidHttpUrl = (value: string): boolean => /^https?:\/\/.+/i.test(value.trim());

interface ProfileErrors {
  bio?: string;
  avatar?: string;
  github?: string;
}

export function ProfilePage() {
  const { user } = useAuth();
  const { data: profile, isLoading, isError, error } = useGetProfileQuery();
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();

  const [bio, setBio] = useState<string>('');
  const [avatar, setAvatar] = useState<string>('');
  const [github, setGithub] = useState<string>('');
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  useEffect(() => {
    if (profile) {
      setBio(profile.bio || '');
      setAvatar(profile.avatar || '');
      setGithub(profile.github || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const validate = (): boolean => {
    const nextErrors: ProfileErrors = {};
    if (bio.length > 300) {
      nextErrors.bio = 'Bio must be 300 characters or fewer';
    }
    if (avatar.trim() && !isValidHttpUrl(avatar)) {
      nextErrors.avatar = 'Avatar must be a valid URL starting with http:// or https://';
    }
    if (github.trim() && !isValidHttpUrl(github)) {
      nextErrors.github = 'GitHub must be a valid URL starting with http:// or https://';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setFeedback(null);

    if (!validate()) return;

    try {
      await updateProfile({
        bio: bio.trim(),
        avatar: avatar.trim(),
        github: github.trim()
      }).unwrap();
      setFeedback({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to update profile.')
      });
    }
  };

  const displayUser = profile?.user || user;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-container narrow">
        {isLoading && <div className="page-status">Loading...</div>}

        {isError && (
          <div className="feedback-banner error">
            {getApiErrorMessage(error, 'Failed to load profile.')}
          </div>
        )}

        {!isLoading && !isError && (
          <div className="profile-stack">
            <section className="panel-card profile-summary">
              <div className="avatar-circle">
                {avatar ? (
                  <img src={avatar} alt={displayUser?.name || 'Avatar'} />
                ) : (
                  <span>{(displayUser?.name || 'U').charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div>
                <h1 className="profile-name">{displayUser?.name}</h1>
                <p className="profile-email">{displayUser?.email}</p>
                <span className="badge role-badge">{displayUser?.role}</span>
              </div>
            </section>

            <section className="panel-card">
              <h2>Edit Profile</h2>
              <form onSubmit={handleSubmit} noValidate className="form-stack">
                <div className="form-group">
                  <label htmlFor="profile-bio">BIO</label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell your team about yourself..."
                  />
                  <span className="char-count">{bio.length}/300</span>
                  {errors.bio && <span className="field-error">{errors.bio}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="profile-avatar">AVATAR URL</label>
                  <input
                    id="profile-avatar"
                    type="url"
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value)}
                    placeholder="https://..."
                  />
                  {errors.avatar && <span className="field-error">{errors.avatar}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="profile-github">GITHUB URL</label>
                  <input
                    id="profile-github"
                    type="url"
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    placeholder="https://github.com/..."
                  />
                  {errors.github && <span className="field-error">{errors.github}</span>}
                </div>

                {feedback && (
                  <div className={`feedback-banner ${feedback.type}`}>{feedback.text}</div>
                )}

                <button type="submit" className="btn btn-primary btn-full" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

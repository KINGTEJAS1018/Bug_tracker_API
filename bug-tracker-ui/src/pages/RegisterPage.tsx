import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ApiSuccessResponse, AuthPayload, UserRole } from '../types';
import axiosInstance from '../utils/axiosInstance';
import { getApiErrorMessage } from '../utils/errorHelpers';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES: UserRole[] = ['admin', 'developer', 'reporter'];

interface RegisterErrors {
  name?: string;
  role?: string;
  email?: string;
  password?: string;
}

export function RegisterPage() {
  const { isAuthenticated, isInitialized, login } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState<string>('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (isInitialized && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isInitialized, isAuthenticated, navigate]);

  const validate = (): boolean => {
    const nextErrors: RegisterErrors = {};
    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }
    if (!role || !VALID_ROLES.includes(role)) {
      nextErrors.role = 'Role is required';
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (!password || password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setServerError('');

    if (!validate() || !role) return;

    setIsSubmitting(true);
    try {
      const response = await axiosInstance.post<ApiSuccessResponse<AuthPayload>>(
        '/api/auth/register',
        {
          name: name.trim(),
          email: email.trim(),
          password,
          role
        }
      );
      const { token, user } = response.data.data;
      login(token, user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-layout">
      <div className="auth-header">
        <div className="auth-logo">
          <span className="brand-dot" aria-hidden="true" />
          <h1>Bug Tracker</h1>
        </div>
        <p className="auth-subtitle">Create your account</p>
      </div>

      <section className="auth-card">
        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="register-name">NAME</label>
              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="register-role">ROLE</label>
              <select
                id="register-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole | '')}
              >
                <option value="">Select...</option>
                <option value="reporter">reporter</option>
                <option value="developer">developer</option>
                <option value="admin">admin</option>
              </select>
              {errors.role && <span className="field-error">{errors.role}</span>}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-email">EMAIL</label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="register-password">PASSWORD</label>
            <input
              id="register-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 characters"
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          {serverError && <div className="feedback-banner error">{serverError}</div>}

          <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </section>
    </main>
  );
}

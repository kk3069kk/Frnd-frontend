import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { SparkIcon } from '../components/Icons';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    age: '',
    gender: 'female',
    interestedIn: 'everyone',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register({ ...form, age: Number(form.age) });
      navigate('/profile?welcome=1', { replace: true });
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <SparkIcon width={40} height={40} />
          <span>spark</span>
        </div>
        <h1>Create your account</h1>
        <form onSubmit={submit} className="form">
          <label>
            First name
            <input required maxLength={50} value={form.name} onChange={set('name')} />
          </label>
          <label>
            Email
            <input type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={form.password}
              onChange={set('password')}
            />
          </label>
          <div className="row">
            <label>
              Age
              <input type="number" min={18} max={100} required value={form.age} onChange={set('age')} />
            </label>
            <label>
              I am
              <select value={form.gender} onChange={set('gender')}>
                <option value="female">Woman</option>
                <option value="male">Man</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>
          <label>
            Show me
            <select value={form.interestedIn} onChange={set('interestedIn')}>
              <option value="everyone">Everyone</option>
              <option value="female">Women</option>
              <option value="male">Men</option>
            </select>
          </label>
          {error && <div className="alert">{error}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Creating account…' : 'Sign up'}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

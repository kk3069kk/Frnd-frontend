import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg, imgUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { PlusIcon, XIcon } from '../components/Icons';

const MAX_PHOTOS = 6;

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const [params] = useSearchParams();
  const fileInput = useRef(null);
  const [form, setForm] = useState({
    name: user.name,
    age: user.age,
    gender: user.gender,
    interestedIn: user.interestedIn,
    bio: user.bio || '',
    interests: (user.interests || []).join(', '),
  });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const fail = (err) => setStatus({ type: 'error', text: errMsg(err) });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });
    try {
      const { data } = await api.put('/users/me', {
        ...form,
        age: Number(form.age),
        interests: form.interests.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setUser(data.user);
      setStatus({ type: 'ok', text: 'Profile saved' });
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('photo', file);
    setUploading(true);
    try {
      const { data } = await api.post('/users/me/photos', fd);
      setUser(data.user);
    } catch (err) {
      fail(err);
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async (i) => {
    try {
      const { data } = await api.delete(`/users/me/photos/${i}`);
      setUser(data.user);
    } catch (err) {
      fail(err);
    }
  };

  const makeMain = async (i) => {
    if (i === 0) return;
    try {
      const { data } = await api.put(`/users/me/photos/${i}/primary`);
      setUser(data.user);
    } catch (err) {
      fail(err);
    }
  };

  const slots = Array.from({ length: MAX_PHOTOS }, (_, i) => user.photos[i] || null);

  return (
    <div className="profile">
      {params.get('welcome') && (
        <div className="banner banner-static">Welcome to Spark! Add a few photos and a bio to get started.</div>
      )}

      <h3 className="section-title">Photos</h3>
      <div className="photo-grid">
        {slots.map((p, i) =>
          p ? (
            <div key={p} className={`photo-slot ${i === 0 ? 'main' : ''}`}>
              <img src={imgUrl(p)} alt="" onClick={() => makeMain(i)} title={i ? 'Make main photo' : 'Main photo'} />
              {i === 0 && <span className="main-label">Main</span>}
              <button className="photo-remove" onClick={() => removePhoto(i)} aria-label="Remove photo">
                <XIcon width={14} height={14} />
              </button>
            </div>
          ) : (
            <button
              key={`empty-${i}`}
              className="photo-slot empty"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              aria-label="Add photo"
            >
              {uploading && i === user.photos.length ? <div className="pulse small" /> : <PlusIcon />}
            </button>
          )
        )}
      </div>
      <p className="hint">Tap a photo to make it your main one. JPG, PNG or WEBP up to 5 MB.</p>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={upload} />

      <form className="form" onSubmit={save}>
        <h3 className="section-title">About you</h3>
        <div className="row">
          <label>
            Name
            <input required maxLength={50} value={form.name} onChange={set('name')} />
          </label>
          <label>
            Age
            <input type="number" min={18} max={100} required value={form.age} onChange={set('age')} />
          </label>
        </div>
        <label>
          Bio
          <textarea rows={3} maxLength={500} value={form.bio} onChange={set('bio')} placeholder="A little about you…" />
        </label>
        <label>
          Interests <small>(comma separated)</small>
          <input value={form.interests} onChange={set('interests')} placeholder="Hiking, Coffee, Movies" />
        </label>
        <div className="row">
          <label>
            I am
            <select value={form.gender} onChange={set('gender')}>
              <option value="female">Woman</option>
              <option value="male">Man</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>
            Show me
            <select value={form.interestedIn} onChange={set('interestedIn')}>
              <option value="everyone">Everyone</option>
              <option value="female">Women</option>
              <option value="male">Men</option>
            </select>
          </label>
        </div>
        {status.text && <div className={status.type === 'ok' ? 'alert alert-ok' : 'alert'}>{status.text}</div>}
        <button className="btn btn-primary btn-block" disabled={saving}>
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </form>

      <button className="btn btn-ghost btn-block logout" onClick={logout}>
        Log out
      </button>
    </div>
  );
}

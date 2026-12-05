import { imgUrl } from '../api';

export default function Avatar({ user, size = 48, className = '' }) {
  const photo = user?.photos?.[0];
  const style = { width: size, height: size, fontSize: size * 0.4 };
  return photo ? (
    <img className={`avatar ${className}`} style={style} src={imgUrl(photo)} alt={user.name} />
  ) : (
    <div className={`avatar avatar-fallback ${className}`} style={style}>
      {user?.name?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Settings,
  Users,
  Shield,
  UserPlus,
  Trash2,
  CheckCircle2,
  XCircle,
  Save,
  Lock,
} from 'lucide-react';
import { apiClient } from '../../../core/api/apiClient';
import { useAuth } from '../../../core/auth/AuthContext';
import type { AuthUser, UserRole } from '../../../core/auth/AuthContext';

const PERMISSION_MATRIX = [
  { capability: 'Ver Dashboard, Ofertas y Métricas', admin: true, analyst: true, viewer: true },
  { capability: 'Ejecutar Scraping Manual (Global / Proveedor / Producto)', admin: true, analyst: true, viewer: false },
  { capability: 'Crear / Editar / Eliminar Productos, Marcas y Categorías', admin: true, analyst: true, viewer: false },
  { capability: 'Crear / Pausar / Silenciar Reglas de Alerta y Probar Canales', admin: true, analyst: true, viewer: false },
  { capability: 'Pausar Proveedores y Cambiar Frecuencia de Scheduler', admin: true, analyst: false, viewer: false },
  { capability: 'Gestionar Usuarios y Cambiar Roles en Tiempo Real (tabla users)', admin: true, analyst: false, viewer: false },
];

export const SettingsPage = () => {
  const { user, hasRole, refreshUser } = useAuth();
  const isAdmin = hasRole('ADMIN');

  const [usersList, setUsersList] = useState<AuthUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Preferencias del usuario actual
  const [prefs, setPrefs] = useState({
    full_name: user?.full_name || '',
    telegram_chat_id: user?.telegram_chat_id || '',
    email_digest_mode: (user?.email_digest_mode || 'IMMEDIATE') as 'IMMEDIATE' | 'DAILY_DIGEST',
  });

  // Modal crear usuario (ADMIN)
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    role: 'ANALYST' as UserRole,
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setLoadingUsers(true);
      const res = await apiClient.get<AuthUser[]>('/users');
      setUsersList(res.data);
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'No se pudo cargar la tabla users.', 'error');
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.patch('/auth/preferences', prefs);
      await refreshUser();
      showToast('Preferencias de notificación guardadas.');
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error guardando preferencias.', 'error');
    }
  };

  const handleRoleChange = async (userId: number, newRole: UserRole) => {
    try {
      await apiClient.patch(`/users/${userId}/role`, { role: newRole });
      showToast(`Rol actualizado a ${newRole} en la tabla users (efecto inmediato).`);
      await loadUsers();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error cambiando rol.', 'error');
    }
  };

  const handleToggleUserStatus = async (userId: number) => {
    try {
      await apiClient.patch(`/users/${userId}/status`);
      showToast('Estado de cuenta actualizado en tiempo real.');
      await loadUsers();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error cambiando estado.', 'error');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/users', newUserForm);
      setIsNewUserOpen(false);
      setNewUserForm({ username: '', email: '', full_name: '', password: '', role: 'ANALYST' });
      showToast('Usuario registrado en tabla users.');
      await loadUsers();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error creando usuario.', 'error');
    }
  };

  const handleDeleteUser = async (userId: number, username: string) => {
    try {
      await apiClient.delete(`/users/${userId}`);
      showToast(`Usuario '${username}' eliminado.`);
      await loadUsers();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Error eliminando usuario.', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 3000,
            padding: '1rem 1.4rem',
            background: toast.type === 'success' ? 'rgba(0, 255, 102, 0.12)' : 'rgba(255, 51, 51, 0.12)',
            border: `1px solid ${toast.type === 'success' ? '#00ff66' : '#ff3333'}`,
            color: toast.type === 'success' ? '#00ff66' : '#ff6666',
            fontFamily: 'monospace',
          }}
        >
          {toast.message}
        </div>
      )}

      <header className="sharp-header">
        <div>
          <h1><Settings size={28} color="var(--accent)" /> SEGURIDAD, ROLES & CONFIGURACIÓN</h1>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', letterSpacing: '1px' }}>
            CONTROL DE ACCESO RBAC EN TIEMPO REAL (TABLA USERS) Y PREFERENCIAS DE NOTIFICACIÓN
          </div>
        </div>
        {isAdmin && (
          <button type="button" className="sharp-btn" onClick={() => setIsNewUserOpen(true)}>
            <UserPlus size={16} /> Nuevo Usuario
          </button>
        )}
      </header>

      {/* GESTIÓN DE USUARIOS Y ROLES (SOLO ADMIN) */}
      <div className="table-container" style={{ marginBottom: '2rem' }}>
        <div style={{ padding: '1.25rem', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title" style={{ margin: 0, fontSize: '0.95rem' }}>
            <Users size={18} color="var(--accent)" /> Gestión de Usuarios y Roles (`users`)
          </h2>
          <span className="panel-chip accent">TU ROL ACTUAL: {user?.role}</span>
        </div>

        {!isAdmin ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#ffb74d', fontSize: '0.88rem' }}>
            <Lock size={28} style={{ margin: '0 auto 0.6rem', display: 'block' }} />
            Módulo restringido: solo el rol <strong>ADMIN</strong> puede listar o modificar usuarios y roles en tiempo real.
            Tu rol actual es <strong>{user?.role}</strong>.
          </div>
        ) : (
          <table className="sharp-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>USUARIO / NOMBRE</th>
                <th>CORREO</th>
                <th>ROL EN TIEMPO REAL</th>
                <th>ÚLTIMO ACCESO</th>
                <th>ESTADO</th>
                <th>ACCIÓN</th>
              </tr>
            </thead>
            <tbody>
              {loadingUsers ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--accent)' }}>Cargando usuarios...</td></tr>
              ) : (
                usersList.map((u) => (
                  <tr key={u.user_id}>
                    <td style={{ color: '#777' }}>#{u.user_id}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#fff' }}>{u.username}</div>
                      <div style={{ fontSize: '0.75rem', color: '#888' }}>{u.full_name || '-'}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{u.email}</td>
                    <td>
                      <select
                        value={u.role}
                        disabled={u.user_id === user?.user_id}
                        onChange={(e) => handleRoleChange(u.user_id, e.target.value as UserRole)}
                        style={{
                          background: '#0a0a0a',
                          border: `1px solid ${u.role === 'ADMIN' ? 'var(--accent)' : u.role === 'ANALYST' ? '#ffb74d' : '#555'}`,
                          color: u.role === 'ADMIN' ? 'var(--accent)' : u.role === 'ANALYST' ? '#ffb74d' : '#ccc',
                          padding: '0.4rem 0.7rem',
                          fontWeight: 700,
                          fontFamily: 'monospace',
                        }}
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="ANALYST">ANALYST</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.76rem', color: '#888' }}>
                      {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Sin accesos'}
                    </td>
                    <td>
                      <button
                        type="button"
                        disabled={u.user_id === user?.user_id}
                        onClick={() => handleToggleUserStatus(u.user_id)}
                        style={{
                          background: u.is_active ? 'rgba(0,255,102,0.12)' : 'rgba(255,51,51,0.12)',
                          border: `1px solid ${u.is_active ? '#00ff66' : '#ff3333'}`,
                          color: u.is_active ? '#00ff66' : '#ff3333',
                          padding: '0.3rem 0.65rem',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: u.user_id === user?.user_id ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        {u.is_active ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                        {u.is_active ? 'ACTIVO' : 'BLOQUEADO'}
                      </button>
                    </td>
                    <td>
                      {u.user_id !== user?.user_id && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u.user_id, u.username)}
                          className="sharp-btn danger"
                          style={{ padding: '0.35rem', borderColor: '#ff3333', color: '#ff3333', boxShadow: 'none' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '1.5rem' }}>
        {/* MATRIZ DE PERMISOS RBAC */}
        <div className="table-container">
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #222' }}>
            <h3 style={{ fontSize: '0.9rem', color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Shield size={16} /> MATRIZ DE PERMISOS EN TIEMPO REAL
            </h3>
          </div>
          <table className="sharp-table">
            <thead>
              <tr>
                <th>CAPACIDAD DEL SISTEMA</th>
                <th style={{ textAlign: 'center' }}>ADMIN</th>
                <th style={{ textAlign: 'center' }}>ANALYST</th>
                <th style={{ textAlign: 'center' }}>VIEWER</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td style={{ fontSize: '0.82rem' }}>{row.capability}</td>
                  <td style={{ textAlign: 'center', color: row.admin ? '#00ff66' : '#555' }}>{row.admin ? '✓' : '✕'}</td>
                  <td style={{ textAlign: 'center', color: row.analyst ? '#00ff66' : '#555' }}>{row.analyst ? '✓' : '✕'}</td>
                  <td style={{ textAlign: 'center', color: row.viewer ? '#00ff66' : '#555' }}>{row.viewer ? '✓' : '✕'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PREFERENCIAS DE NOTIFICACIÓN DEL USUARIO ACTUAL */}
        <div className="sharp-panel" style={{ alignSelf: 'start' }}>
          <h3 style={{ fontSize: '0.9rem', color: 'var(--accent)', marginBottom: '1rem' }}>
            MIS PREFERENCIAS DE NOTIFICACIÓN
          </h3>
          <form onSubmit={handleSavePrefs} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.35rem' }}>NOMBRE COMPLETO</label>
              <input
                type="text"
                value={prefs.full_name}
                onChange={(e) => setPrefs({ ...prefs, full_name: e.target.value })}
                style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.35rem' }}>TELEGRAM CHAT ID</label>
              <input
                type="text"
                value={prefs.telegram_chat_id}
                onChange={(e) => setPrefs({ ...prefs, telegram_chat_id: e.target.value })}
                placeholder="Ej. 987654321"
                style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem', fontFamily: 'monospace' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#aaa', marginBottom: '0.35rem' }}>MODO DE CORREOS DE ALERTA [ALERT-04]</label>
              <select
                value={prefs.email_digest_mode}
                onChange={(e) => setPrefs({ ...prefs, email_digest_mode: e.target.value as any })}
                style={{ width: '100%', background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }}
              >
                <option value="IMMEDIATE">Correo individual inmediato por evento</option>
                <option value="DAILY_DIGEST">Resumen diario matutino (Digest)</option>
              </select>
            </div>
            <button type="submit" className="sharp-btn" style={{ justifyContent: 'center' }}>
              <Save size={15} /> GUARDAR PREFERENCIAS
            </button>
          </form>
        </div>
      </div>

      {/* MODAL CREAR USUARIO */}
      {isNewUserOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="sharp-panel" style={{ width: '100%', maxWidth: '480px', borderColor: 'var(--accent)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ color: 'var(--accent)' }}>REGISTRAR NUEVO USUARIO</h3>
              <button onClick={() => setIsNewUserOpen(false)} style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <input required placeholder="Username (ej. juanperez)" value={newUserForm.username} onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })} style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }} />
              <input required type="email" placeholder="Correo corporativo" value={newUserForm.email} onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })} style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }} />
              <input placeholder="Nombre completo" value={newUserForm.full_name} onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })} style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }} />
              <input required type="password" placeholder="Contraseña inicial" value={newUserForm.password} onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })} style={{ background: '#0a0a0a', border: '1px solid #333', color: '#fff', padding: '0.65rem' }} />
              <select value={newUserForm.role} onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as UserRole })} style={{ background: '#0a0a0a', border: '1px solid var(--accent)', color: '#fff', padding: '0.65rem' }}>
                <option value="ADMIN">ADMIN (Control Total)</option>
                <option value="ANALYST">ANALYST (Operativo Compras)</option>
                <option value="VIEWER">VIEWER (Solo Lectura)</option>
              </select>
              <button type="submit" className="sharp-btn" style={{ justifyContent: 'center', marginTop: '0.4rem' }}>
                CREAR USUARIO EN TABLA USERS
              </button>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
};

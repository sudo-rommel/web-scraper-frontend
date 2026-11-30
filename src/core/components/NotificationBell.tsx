import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, ExternalLink, BellOff, Zap } from 'lucide-react';
import { API_BASE_URL, AUTH_TOKEN_KEY } from '../api/apiClient';
import { alertService } from '../../features/alerts/services/alertService';
import type { AlertEvent } from '../../features/alerts/types';
import { useAuth } from '../auth/AuthContext';

export const NotificationBell = () => {
  const { user, hasPermission } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [events, setEvents] = useState<AlertEvent[]>([]);
  const [livePopup, setLivePopup] = useState<any | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const [countRes, eventsRes] = await Promise.all([
        alertService.getUnreadCount(),
        alertService.getEvents({ limit: 12 }),
      ]);
      setUnreadCount(countRes.unread_count);
      setEvents(eventsRes);
    } catch {
      // Silencioso para no ensuciar la UI si la API está reiniciando
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Conexión SSE en tiempo real para recibir alertas al instante
  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;

    const es = new EventSource(`${API_BASE_URL}/alerts/stream?token=${encodeURIComponent(token)}`);
    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data.type === 'ALERT_TRIGGERED') {
          setLivePopup(data);
          loadNotifications();
          window.dispatchEvent(new CustomEvent('cirion-alert-received', { detail: data }));
          setTimeout(() => setLivePopup(null), 7000);
        }
      } catch {
        // Ignorar keepalive
      }
    };

    const poll = setInterval(loadNotifications, 15000);
    return () => {
      es.close();
      clearInterval(poll);
    };
  }, [user, loadNotifications]);

  const handleMarkRead = async (eventId: number) => {
    try {
      await alertService.markEventRead(eventId);
      setEvents((prev) => prev.map((e) => (e.event_id === eventId ? { ...e, is_read: true } : e)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await alertService.markAllRead();
      setEvents((prev) => prev.map((e) => ({ ...e, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleQuickSnooze = async (ruleId: number) => {
    try {
      await alertService.snoozeRule(ruleId, '24h');
      window.dispatchEvent(new CustomEvent('cirion-alert-received'));
    } catch {
      // ignore
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Popup flotante en tiempo real al dispararse una alerta */}
      {livePopup && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 3000,
            width: '360px',
            background: '#0b161a',
            border: '1px solid var(--accent)',
            borderLeft: '4px solid #00ff66',
            padding: '1rem',
            boxShadow: '0 8px 30px rgba(0, 240, 255, 0.25)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <span style={{ color: '#00ff66', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Zap size={14} /> ALERTA DISPARADA EN TIEMPO REAL
            </span>
            <button onClick={() => setLivePopup(null)} style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.9rem' }}>{livePopup.product_name}</div>
          <div style={{ fontSize: '0.78rem', color: '#ccc', marginTop: '0.25rem' }}>{livePopup.message}</div>
          <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
            <span style={{ color: '#00ff66', fontWeight: 800 }}>${Number(livePopup.detected_price_usd).toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</span>
            <Link to="/alerts" onClick={() => setLivePopup(null)} style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: '0.75rem', fontWeight: 700 }}>
              VER EN ALERTAS →
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setIsOpen((o) => !o);
          if (!isOpen) loadNotifications();
        }}
        className="sharp-btn"
        style={{
          padding: '0.45rem 0.8rem',
          position: 'relative',
          borderColor: unreadCount > 0 ? '#00ff66' : '#333',
          color: unreadCount > 0 ? '#00ff66' : '#ccc',
        }}
        title="Centro de Notificaciones en Tiempo Real"
      >
        <Bell size={16} />
        <span style={{ fontSize: '0.75rem' }}>ALERTAS</span>
        {unreadCount > 0 && (
          <span
            style={{
              background: '#ff3333',
              color: '#fff',
              fontSize: '0.68rem',
              fontWeight: 800,
              padding: '0.05rem 0.4rem',
              borderRadius: '10px',
              marginLeft: '0.2rem',
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 8px)',
            width: '410px',
            maxHeight: '480px',
            overflowY: 'auto',
            background: '#0d0d0d',
            border: '1px solid var(--accent)',
            zIndex: 2000,
            boxShadow: '0 12px 35px rgba(0, 0, 0, 0.85)',
          }}
        >
          <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '0.8rem', letterSpacing: '1px', color: 'var(--accent)' }}>
              CENTRO DE NOTIFICACIONES ({unreadCount})
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                style={{ background: 'transparent', border: 'none', color: '#00ff66', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <CheckCheck size={14} /> Marcar todas
              </button>
            )}
          </div>

          {events.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#777', fontSize: '0.82rem' }}>
              Sin notificaciones recientes. Crea una regla en Alertas para monitorear precios.
            </div>
          ) : (
            <div>
              {events.map((ev) => (
                <div
                  key={ev.event_id}
                  style={{
                    padding: '0.85rem 1rem',
                    borderBottom: '1px solid #1a1a1a',
                    background: ev.is_read ? 'transparent' : 'rgba(0, 240, 255, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#fff' }}>
                      {ev.product_name || `Producto #${ev.product_id}`}
                    </div>
                    <span style={{ color: '#00ff66', fontWeight: 800, fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      ${ev.detected_price_usd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#aaa', marginTop: '0.25rem', lineHeight: 1.4 }}>
                    {ev.message}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.55rem', fontSize: '0.7rem', color: '#777' }}>
                    <span>{ev.vendor_name} · {new Date(ev.triggered_at).toLocaleTimeString()}</span>
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                      {ev.product_url && (
                        <a href={ev.product_url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                          Tienda <ExternalLink size={11} />
                        </a>
                      )}
                      {hasPermission('alerts:write') && (
                        <button
                          type="button"
                          onClick={() => handleQuickSnooze(ev.rule_id)}
                          title="Silenciar regla por 24 horas"
                          style={{ background: 'transparent', border: 'none', color: '#ffb74d', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.7rem' }}
                        >
                          <BellOff size={11} /> 24h
                        </button>
                      )}
                      {!ev.is_read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(ev.event_id)}
                          style={{ background: 'transparent', border: 'none', color: '#00ff66', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.7rem' }}
                        >
                          <Check size={12} /> Leída
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid #222', textAlign: 'center' }}>
            <Link
              to="/alerts"
              onClick={() => setIsOpen(false)}
              style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '1px' }}
            >
              IR AL PANEL DE ALERTAS & REGLAS →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

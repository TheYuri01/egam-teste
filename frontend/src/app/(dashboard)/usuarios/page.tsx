'use client';

import { useEffect, useState } from 'react';
import { PageContainer } from '@/components/ui/PageContainer';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageContent } from '@/components/ui/PageContent';
import { Modal } from '@/components/ui/Modal';
import { API_URL } from '@/lib/sessao';

type Usuario = {
  id: number;
  nome: string;
  email: string;
  status: string;
  data_criacao: string;
  auth_id: string | null;
};

function formatarData(valor: string | null | undefined): string {
  if (!valor) return '—';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR');
}

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState('');

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [status, setStatus] = useState('ATIVO');

  function obterToken(): string {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('igam_token') ?? '';
  }

  async function buscarUsuarios() {
    setLoading(true);
    setErro('');
    try {
      const res = await fetch(`${API_URL}/usuarios`, {
        headers: { Authorization: `Bearer ${obterToken()}` },
      });
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('igam_token');
        window.location.href = '/login';
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não foi possível carregar os usuários.');
      setUsuarios(data);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar os usuários.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    buscarUsuarios();
  }, []);

  function abrirModalNovo() {
    setEditando(null);
    setNome('');
    setEmail('');
    setSenha('');
    setStatus('ATIVO');
    setErroForm('');
    setModalAberto(true);
  }

  function abrirModalEditar(usuario: Usuario) {
    setEditando(usuario);
    setNome(usuario.nome);
    setEmail(usuario.email);
    setSenha('');
    setStatus(usuario.status);
    setErroForm('');
    setModalAberto(true);
  }

  async function salvarUsuario(evento: React.FormEvent) {
    evento.preventDefault();
    setErroForm('');

    if (senha && senha.length < 6) {
      setErroForm('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setSalvando(true);
    try {
      const url = editando
        ? `${API_URL}/usuarios/${editando.id}`
        : `${API_URL}/usuarios`;

      const method = editando ? 'PUT' : 'POST';

      const payload: any = { nome, email, status };
      if (senha) payload.senha = senha;

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${obterToken()}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar o usuário.');

      setModalAberto(false);
      buscarUsuarios();
    } catch (err) {
      setErroForm(err instanceof Error ? err.message : 'Erro ao salvar o usuário.');
    } finally {
      setSalvando(false);
    }
  }

  async function deletarUsuario(id: number) {
    if (!confirm('Excluir este usuário? O acesso será removido definitivamente.')) return;

    try {
      const res = await fetch(`${API_URL}/usuarios/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${obterToken()}` },
      });
      if (!res.ok) throw new Error('Erro ao excluir o usuário.');
      buscarUsuarios();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir o usuário.');
    }
  }

  const temaClaro = {
    '--background': '#E6ECF2',
    '--foreground': '#1F2937',
    '--card': '#FFFFFF',
    '--card-hover': '#F3F4F6',
    '--border': '#E3E8EF',
    '--text-muted': '#6B7280',
    '--text-subtle': '#9CA3AF',
  } as React.CSSProperties;

  const inputStyle = {
    backgroundColor: '#F8FAFC',
    border: '1px solid #D1D5DB',
    color: '#1F2937',
  };

  return (
    <div style={{ ...temaClaro, minHeight: '100vh', backgroundColor: 'var(--background)' }}>
      <PageContainer>
        <PageHeader
          title="Gestão de Usuários"
          actions={
            <button onClick={abrirModalNovo} className="button button--cyan">
              + Novo Usuário
            </button>
          }
        />

        <PageContent>
          {erro && (
            <div className="form-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <span>{erro}</span>
              <button onClick={buscarUsuarios} className="button button--secondary" style={{ height: '32px' }}>
                Tentar novamente
              </button>
            </div>
          )}

          {loading && <p className="empty-state">Carregando usuários...</p>}

          {!loading && !erro && usuarios.length === 0 && (
            <p className="empty-state">Nenhum usuário cadastrado. Clique em "+ Novo Usuário" para começar.</p>
          )}

          {!loading && !erro && usuarios.length > 0 && (
            <div className="table-container" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <table className="table-standard" style={{ backgroundColor: 'var(--card)' }}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Status</th>
                    <th>Criado em</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((user) => (
                    <tr key={user.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{user.id}</td>
                      <td style={{ fontWeight: 600, color: 'var(--foreground)' }}>{user.nome}</td>
                      <td style={{ color: 'var(--foreground)' }}>{user.email}</td>
                      <td>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '0.8rem',
                            fontWeight: 500,
                            color: '#4B5563',
                          }}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{formatarData(user.data_criacao)}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => abrirModalEditar(user)}
                          style={{ padding: '6px 12px', borderRadius: '4px', background: 'transparent', color: '#2563EB', border: 'none', cursor: 'pointer', fontWeight: 500, marginRight: '4px' }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#EFF6FF'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          Editar
                        </button>

                        <button
                          onClick={() => deletarUsuario(user.id)}
                          style={{ padding: '6px 12px', borderRadius: '4px', background: 'transparent', color: '#DC2626', border: 'none', cursor: 'pointer', fontWeight: 500 }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FEF2F2'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PageContent>

        <Modal
          isOpen={modalAberto}
          onClose={() => setModalAberto(false)}
          title={editando ? 'Editar Usuário' : 'Novo Usuário'}
          maxWidth="500px"
        >
          <form onSubmit={salvarUsuario} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {erroForm && <div className="form-error">{erroForm}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="user-nome" style={{ color: 'var(--foreground)' }}>Nome completo</label>
              <input
                id="user-nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                disabled={salvando}
                style={inputStyle}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-email" style={{ color: 'var(--foreground)' }}>E-mail</label>
              <input
                id="user-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={salvando}
                style={inputStyle}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-senha" style={{ color: 'var(--foreground)' }}>
                {editando ? 'Nova senha (opcional)' : 'Senha inicial'}
              </label>
              <input
                id="user-senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required={!editando}
                minLength={6}
                disabled={salvando}
                placeholder={editando ? 'Deixe em branco para não alterar' : 'Mínimo de 6 caracteres'}
                style={inputStyle}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-status" style={{ color: 'var(--foreground)' }}>Status</label>
              <select
                id="user-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={salvando}
                style={inputStyle}
              >
                <option value="ATIVO">ATIVO</option>
                <option value="INATIVO">INATIVO</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="button button--secondary"
                disabled={salvando}
              >
                Cancelar
              </button>
              <button type="submit" className="button button--cyan" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </Modal>
      </PageContainer>
    </div>
  );
}
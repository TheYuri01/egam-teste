'use client';

import { useCallback, useEffect, useState } from 'react';
import { PageContainer } from '@/components/ui/PageContainer';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageContent } from '@/components/ui/PageContent';
import { Modal } from '@/components/ui/Modal';
import { API_URL } from '@/lib/sessao';

type Ong = {
  id: string;
  nome: string;
  email: string;
  cnpj: string;
  status: string;
  criado_em: string;
};

function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

function formatarCnpj(digitos: string): string {
  const d = digitos.slice(0, 14);
  let resultado = d.slice(0, 2);
  if (d.length > 2) resultado += `.${d.slice(2, 5)}`;
  if (d.length > 5) resultado += `.${d.slice(5, 8)}`;
  if (d.length > 8) resultado += `/${d.slice(8, 12)}`;
  if (d.length > 12) resultado += `-${d.slice(12, 14)}`;
  return resultado;
}

function cnpjValido(digitos: string): boolean {
  if (!/^\d{14}$/.test(digitos) || /^(\d)\1{13}$/.test(digitos)) return false;

  function calcular(base: string, pesos: number[]): number {
    const soma = base.split('').reduce((total, digito, indice) => total + Number(digito) * pesos[indice], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  }

  const dv1 = calcular(digitos.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const dv2 = calcular(digitos.slice(0, 12) + dv1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return dv1 === Number(digitos[12]) && dv2 === Number(digitos[13]);
}

function formatarData(valor: string | null | undefined): string {
  if (!valor) return '—';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR');
}

function obterToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('igam_token') ?? '';
}

export default function OngsPage() {
  const [ongs, setOngs] = useState<Ong[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Ong | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState('');

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [status, setStatus] = useState('APROVADA');

  function tratarErroAuth(res: Response): boolean {
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('igam_token');
      window.location.href = '/login';
      return true;
    }
    return false;
  }

  const buscarOngs = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const res = await fetch(`${API_URL}/admin/ongs`, {
        headers: { Authorization: `Bearer ${obterToken()}` },
      });

      if (tratarErroAuth(res)) return;

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não foi possível carregar as ONGs.');
      setOngs(data);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar as ONGs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    buscarOngs();
  }, [buscarOngs]);

  function abrirModalNovo() {
    setEditando(null);
    setNome('');
    setEmail('');
    setSenha('');
    setCnpj('');
    setStatus('APROVADA');
    setErroForm('');
    setModalAberto(true);
  }

  function abrirModalEditar(ong: Ong) {
    setEditando(ong);
    setNome(ong.nome);
    setEmail(ong.email);
    setSenha('');
    setCnpj(formatarCnpj(apenasDigitos(ong.cnpj ?? '')));
    setStatus(ong.status);
    setErroForm('');
    setModalAberto(true);
  }

  async function salvarOng(evento: React.FormEvent) {
    evento.preventDefault();
    setErroForm('');

    const digitos = apenasDigitos(cnpj);
    if (!cnpjValido(digitos)) {
      setErroForm('Informe um CNPJ válido.');
      return;
    }

    if (senha && senha.length < 6) {
      setErroForm('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setSalvando(true);
    try {
      const url = editando
        ? `${API_URL}/admin/ongs/${encodeURIComponent(editando.email)}`
        : `${API_URL}/admin/ongs`;
      const res = await fetch(url, {
        method: editando ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${obterToken()}`,
        },
        body: JSON.stringify(
          editando
            ? { nome, cnpj: digitos, status, senha }
            : { nome, email, senha, cnpj: digitos }
        ),
      });

      if (tratarErroAuth(res)) return;

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar a ONG.');

      setModalAberto(false);
      buscarOngs();
    } catch (err) {
      setErroForm(err instanceof Error ? err.message : 'Erro ao salvar a ONG.');
    } finally {
      setSalvando(false);
    }
  }

  async function excluirOng(emailOng: string) {
    if (!confirm('Excluir esta ONG? O acesso será removido definitivamente.')) return;

    try {
      const res = await fetch(`${API_URL}/admin/ongs/${encodeURIComponent(emailOng)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${obterToken()}` },
      });

      if (tratarErroAuth(res)) return;

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao excluir a ONG.');
      }
      buscarOngs();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir a ONG.');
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
          title="Gestão de ONGs"
          actions={
            <button onClick={abrirModalNovo} className="button button--cyan">
              + Nova ONG
            </button>
          }
        />

        <PageContent>
          {erro && (
            <div className="form-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <span>{erro}</span>
              <button onClick={buscarOngs} className="button button--secondary" style={{ height: '32px' }}>
                Tentar novamente
              </button>
            </div>
          )}

          {loading && <p className="empty-state">Carregando ONGs...</p>}

          {!loading && !erro && ongs.length === 0 && (
            <p className="empty-state">Nenhuma ONG cadastrada. Clique em "+ Nova ONG" para começar.</p>
          )}

          {!loading && !erro && ongs.length > 0 && (
            <div className="table-container" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <table className="table-standard" style={{ backgroundColor: 'var(--card)' }}>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>CNPJ</th>
                    <th>E-mail</th>
                    <th>Status</th>
                    <th>Criado em</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {ongs.map((ong) => (
                    <tr key={ong.id}>
                      <td style={{ fontWeight: 600, color: 'var(--foreground)' }}>{ong.nome}</td>
                      <td style={{ color: 'var(--foreground)' }}>{ong.cnpj || '—'}</td>
                      <td style={{ color: 'var(--foreground)' }}>{ong.email}</td>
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
                          {ong.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{formatarData(ong.criado_em)}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => abrirModalEditar(ong)}
                          style={{ padding: '6px 12px', borderRadius: '4px', background: 'transparent', color: '#2563EB', border: 'none', cursor: 'pointer', fontWeight: 500, marginRight: '4px' }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#EFF6FF'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          Editar
                        </button>

                        <button
                          onClick={() => excluirOng(ong.email)}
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
          title={editando ? 'Editar ONG' : 'Nova ONG'}
          maxWidth="500px"
        >
          <form onSubmit={salvarOng} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {erroForm && <div className="form-error">{erroForm}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="ong-nome" style={{ color: 'var(--foreground)' }}>Nome da instituição</label>
              <input
                id="ong-nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                disabled={salvando}
                style={inputStyle}
              />
            </div>

            {!editando && (
              <div className="form-group">
                <label className="form-label" htmlFor="ong-email" style={{ color: 'var(--foreground)' }}>E-mail</label>
                <input
                  id="ong-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={salvando}
                  style={inputStyle}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="ong-senha" style={{ color: 'var(--foreground)' }}>
                {editando ? 'Nova senha (opcional)' : 'Senha inicial'}
              </label>
              <input
                id="ong-senha"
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
              <label className="form-label" htmlFor="ong-cnpj" style={{ color: 'var(--foreground)' }}>CNPJ</label>
              <input
                id="ong-cnpj"
                type="text"
                inputMode="numeric"
                value={cnpj}
                onChange={(e) => setCnpj(formatarCnpj(apenasDigitos(e.target.value)))}
                required
                disabled={salvando}
                maxLength={18}
                placeholder="00.000.000/0000-00"
                style={inputStyle}
              />
            </div>

            {editando && (
              <div className="form-group">
                <label className="form-label" htmlFor="ong-status" style={{ color: 'var(--foreground)' }}>Status de acesso</label>
                <select
                  id="ong-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={salvando}
                  style={inputStyle}
                >
                  <option value="APROVADA">APROVADA</option>
                  <option value="PENDENTE">PENDENTE</option>
                </select>
              </div>
            )}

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
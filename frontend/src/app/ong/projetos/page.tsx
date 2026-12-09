'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/ui/Modal';
import { ProjetoCard } from '@/components/projetos/ProjetoCard';
import { ProjetoDetalhe } from '@/components/projetos/ProjetoDetalhe';
import ProjetoForm from '@/components/projetos/ProjetoForm';
import type { Projeto } from '@/types/projeto';
import { API_URL } from '@/lib/sessao';

interface OngInfo {
  email: string;
  cnpj: string | null;
  razao_social: string | null;
}

interface LeiIncentivo {
  id: number;
  nome: string;
}

export default function ProjetosOngPage() {
  const router = useRouter();

  const [ong, setOng] = useState<OngInfo | null>(null);
  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [leis, setLeis] = useState<LeiIncentivo[]>([]);

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [bloqueio, setBloqueio] = useState('');

  const [novoAberto, setNovoAberto] = useState(false);
  const [detalhe, setDetalhe] = useState<Projeto | null>(null);
  const [editando, setEditando] = useState<Projeto | null>(null);

  function tokenAtual(): string {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('igam_token') ?? '';
  }

  const sair = useCallback(() => {
    if (typeof window !== 'undefined') localStorage.removeItem('igam_token');
    router.push('/login');
  }, [router]);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro('');
    setBloqueio('');

    const cabecalhos: HeadersInit = { Authorization: `Bearer ${tokenAtual()}` };

    try {
      const [resOng, resProjetos, resLeis] = await Promise.all([
        fetch(`${API_URL}/ong/me`, { headers: cabecalhos }),
        fetch(`${API_URL}/ong/projetos`, { headers: cabecalhos }),
        fetch(`${API_URL}/projetos/leis-incentivo`, { headers: cabecalhos }),
      ]);

      if (resOng.status === 401 || resProjetos.status === 401) {
        sair();
        return;
      }

      if (resOng.status === 403) {
        router.push('/home');
        return;
      }

      if (resOng.ok) {
        const dadosOng = await resOng.json().catch(() => null);
        if (dadosOng) setOng(dadosOng);
      }

      if (resProjetos.status === 403) {
        setBloqueio('Sua conta ainda está pendente de liberação pelo IGAM. Assim que for aprovada, seus projetos aparecerão aqui.');
        return;
      }

      if (!resProjetos.ok) throw new Error('Não foi possível carregar seus projetos.');

      const dadosProjetos = await resProjetos.json().catch(() => []);
      setProjetos(Array.isArray(dadosProjetos) ? dadosProjetos : []);

      if (resLeis.ok) {
        const dadosLeis = await resLeis.json().catch(() => []);
        setLeis(Array.isArray(dadosLeis) ? dadosLeis : []);
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar seus projetos.');
    } finally {
      setLoading(false);
    }
  }, [router, sair]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!localStorage.getItem('igam_token')) {
      router.push('/login');
      return;
    }
    carregar();
  }, [carregar, router]);

  const temaClaro = {
    '--background': '#F5F7FA',
    '--foreground': '#1F2937',
    '--card': '#FFFFFF',
    '--border': '#E3E8EF',
    '--text-muted': '#6B7280',
    '--text-subtle': '#9CA3AF',
  } as React.CSSProperties;

  return (
    <main style={{ ...temaClaro, minHeight: '100vh', padding: '32px 20px', backgroundColor: 'var(--background)' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--foreground)' }}>
              {ong?.razao_social ?? 'Minha organização'}
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
              CNPJ {ong?.cnpj ?? '—'}
              {ong?.email ? ` · ${ong.email}` : ''}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            {!bloqueio && (
              <button type="button" className="button button--cyan" onClick={() => setNovoAberto(true)}>
                + Novo projeto
              </button>
            )}
            <button type="button" className="button button--secondary" onClick={sair}>
              Sair
            </button>
          </div>
        </header>

        {loading && <p className="empty-state">Carregando seus projetos...</p>}

        {!loading && erro && (
          <div className="form-error" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <span>{erro}</span>
            <button type="button" onClick={carregar} className="button button--secondary" style={{ height: '32px' }}>
              Tentar novamente
            </button>
          </div>
        )}

        {!loading && !erro && bloqueio && (
          <section className="page-content-box" style={{ textAlign: 'center', backgroundColor: 'var(--card)' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px', color: 'var(--foreground)' }}>Cadastro em análise</h2>
            <p style={{ color: 'var(--text-muted)' }}>{bloqueio}</p>
          </section>
        )}

        {!loading && !erro && !bloqueio && projetos.length === 0 && (
          <section className="page-content-box" style={{ textAlign: 'center', backgroundColor: 'var(--card)' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px', color: 'var(--foreground)' }}>Sem projetos por aqui</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              Você ainda não tem projetos cadastrados. Use o botão "+ Novo projeto" para começar.
            </p>
          </section>
        )}

        {!loading && !erro && !bloqueio && projetos.length > 0 && (
          <section aria-label="Lista de projetos" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {projetos.map((projeto) => (
              <ProjetoCard key={projeto.id} projeto={projeto} onVerDetalhes={setDetalhe} onEditar={setEditando} />
            ))}
          </section>
        )}
      </div>

      <Modal isOpen={novoAberto} onClose={() => setNovoAberto(false)} title="Cadastrar novo projeto" maxWidth="700px">
        <ProjetoForm rota="/ong/projetos" cnpjFixo={ong?.cnpj ?? undefined} onSuccess={() => { setNovoAberto(false); carregar(); }} />
      </Modal>

      <Modal isOpen={!!editando} onClose={() => setEditando(null)} title="Editar projeto" maxWidth="700px">
        {editando && <ProjetoForm key={editando.id} projeto={editando} rota="/ong/projetos" cnpjFixo={ong?.cnpj ?? undefined} onSuccess={() => { setEditando(null); carregar(); }} />}
      </Modal>

      <Modal isOpen={!!detalhe} onClose={() => setDetalhe(null)} title={detalhe?.titulo ?? 'Detalhes do projeto'} maxWidth="800px">
        {detalhe && <ProjetoDetalhe projeto={detalhe} leis={leis} base="/ong/projetos" />}
      </Modal>
    </main>
  );
}
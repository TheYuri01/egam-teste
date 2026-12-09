'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageContainer } from '@/components/ui/PageContainer';
import type { Projeto } from '@/types/projeto';
import {
  API_URL,
  buscarUsuarioAtual,
  saudacao,
  primeiroNome,
  type UsuarioAtual,
} from '@/lib/sessao';

function getStatusColor(statusStr?: string | null): string {
  switch (statusStr) {
    case 'aprovado': return '#00A8B5';
    case 'em_analise': return '#fccb62';
    case 'submetido': return '#00c4cc';
    case 'rascunho': return '#9CA3AF';
    case 'reprovado': return '#ee5268';
    default: return '#00c4cc';
  }
}

export default function HomePage() {
  const router = useRouter();
  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [usuario, setUsuario] = useState<UsuarioAtual | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregarDados() {
      const token = localStorage.getItem('igam_token');
      if (!token) {
        router.push('/login');
        return;
      }

      try {
        const [perfil, respostaProjetos] = await Promise.all([
          buscarUsuarioAtual(),
          fetch(`${API_URL}/projetos`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (!perfil || respostaProjetos.status === 401) {
          localStorage.removeItem('igam_token');
          router.push('/login');
          return;
        }

        setUsuario(perfil);

        if (respostaProjetos.ok) {
          const data: Projeto[] = await respostaProjetos.json();
          setProjetos(data);
        }
      } catch (err) {
        console.error('Erro ao carregar home:', err);
      } finally {
        setLoading(false);
      }
    }

    carregarDados();
  }, [router]);

  const projetosOrdenados = [...projetos].sort((a, b) => b.id - a.id);

  const totalInvestido = projetos.reduce((acc, p) => acc + (Number(p.valor_aprovado) || 0), 0);
  const projetosApoiados = projetos.filter((p) => p.status === 'aprovado').length;
  const potencialIncentivo = projetos.reduce((acc, p) => {
    const valorTeto = Number(p.teto_captacao);
    const valorSolicitado = Number(p.valor_solicitado);
    const valorTotal = Number(p.valor_total);
    const valorParaSomar = valorTeto > 0 ? valorTeto : (valorSolicitado > 0 ? valorSolicitado : (valorTotal > 0 ? valorTotal : 0));
    return acc + valorParaSomar;
  }, 0);
  const vidasImpactadas = projetos.reduce((acc, p) => acc + (Number(p.vidas_impactadas) || 0), 0);

  const moeda = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div style={{ backgroundColor: '#E6ECF2', minHeight: '100vh', overflowX: 'hidden' }}>
      <PageContainer>
        
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            {usuario ? `${saudacao()}, ${primeiroNome(usuario.nome)}!` : 'Bem-vindo!'}
          </h1>
        </div>

        {loading ? (
          <p className="empty-state">Carregando painel...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Grid forçado a ter no máximo 2 ou 3 colunas confortáveis */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <MetricCard title="Total Investido" value={moeda(totalInvestido)} iconContent="↗" iconColor="#00A8B5" />
              <MetricCard title="Projetos Apoiados" value={projetosApoiados} iconContent="↗" iconColor="#ee5268" />
              <MetricCard title="Potencial de Incentivo Fiscal" value={moeda(potencialIncentivo)} iconContent="$" iconColor="#fccb62" />
              <MetricCard title="Vidas Impactadas" value={vidasImpactadas.toLocaleString('pt-BR')} iconContent="👥" iconColor="#00c4cc" />
            </div>

            <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)' }}>
              <div style={{ overflowX: 'auto' }}>
                <div style={{ minWidth: '600px' }}>
                  <div style={{ padding: '16px 24px', borderBottom: '1px solid #E5E7EB', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', alignItems: 'center', gap: '16px', backgroundColor: '#F9FAFB' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' }}>Projeto</span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', textTransform: 'uppercase' }}>Status</span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', textAlign: 'right' }}>Valor Solicitado</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {projetosOrdenados.length === 0 ? (
                      <p style={{ padding: '32px', textAlign: 'center', color: '#6B7280' }}>
                        Nenhum projeto cadastrado no momento.
                      </p>
                    ) : (
                      projetosOrdenados.map((projeto) => {
                        const statusAtual = projeto.status ?? 'rascunho';
                        const corStatus = getStatusColor(statusAtual);

                        return (
                          <div
                            key={projeto.id}
                            onClick={() => router.push(`/projetos`)}
                            style={{
                              padding: '20px 24px',
                              borderBottom: '1px solid #E5E7EB',
                              display: 'grid',
                              gridTemplateColumns: '2fr 1fr 1fr',
                              alignItems: 'center',
                              gap: '16px',
                              cursor: 'pointer',
                              transition: 'background 0.2s',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = '#F9FAFB')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                              <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: corStatus, flexShrink: 0 }} />
                              <div>
                                <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#1F2937', marginBottom: '2px' }}>
                                  {projeto.titulo}
                                </h4>
                                <span style={{ fontSize: '13px', color: '#6B7280' }}>
                                  {projeto.razao_social ?? 'OSC não informada'}
                                </span>
                              </div>
                            </div>

                            <div>
                              <span style={{ fontSize: '13px', fontWeight: 600, padding: '4px 10px', borderRadius: '999px', color: corStatus, backgroundColor: `${corStatus}15` }}>
                                {statusAtual.replace(/_/g, ' ')}
                              </span>
                            </div>

                            <div style={{ fontSize: '15px', fontWeight: 500, color: '#4B5563', textAlign: 'right' }}>
                              {projeto.valor_solicitado
                                ? Number(projeto.valor_solicitado).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                                : '—'}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
}

function MetricCard({
  title,
  value,
  iconContent,
  iconColor,
}: {
  title: string;
  value: string | number;
  iconContent: string;
  iconColor: string;
}) {
  return (
    <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
        <span style={{ fontSize: '20px', fontWeight: 700, color: iconColor, lineHeight: 1 }}>{iconContent}</span>
      </div>
      <div style={{ marginTop: 'auto' }}>
        <div 
          style={{ 
            fontSize: 'clamp(24px, 2vw, 28px)', 
            fontWeight: 700, 
            color: '#1F2937', 
            fontVariantNumeric: 'tabular-nums', 
            letterSpacing: '-0.5px',
            whiteSpace: 'nowrap',
            overflow: 'auto',
            scrollbarWidth: 'none'
          }}
        >
          {value}
        </div>
      </div>
    </div>
  );
}
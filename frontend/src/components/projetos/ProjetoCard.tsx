'use client';

import { useState, useEffect, useRef } from 'react';
import type { Projeto, StatusProjeto } from '@/types/projeto';
import styles from './ProjetoCard.module.css';

interface ProjetoCardProps {
  projeto: Projeto;
  onVerDetalhes: (projeto: Projeto) => void;
  onEditar?: (projeto: Projeto) => void;
  onMudarStatus?: (projeto: Projeto, novoStatus: StatusProjeto) => Promise<void> | void;
}

const formatarMoeda = (valor: number) => 
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);

const STATUS_LISTA: { valor: StatusProjeto; label: string }[] = [
  { valor: 'rascunho', label: 'Rascunho' },
  { valor: 'submetido', label: 'Submetido' },
  { valor: 'em_analise', label: 'Em análise' },
  { valor: 'aprovado', label: 'Aprovado' },
  { valor: 'reprovado', label: 'Reprovado' },
];

export function ProjetoCard({ projeto, onVerDetalhes, onEditar, onMudarStatus }: ProjetoCardProps) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroStatus, setErroStatus] = useState<string | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);

  const valorArrecadado = Number(projeto.valor_solicitado) || 0;
  const meta = Number(projeto.teto_captacao) || Number(projeto.valor_total) || 0;
  const publico = projeto.pessoas_alcancadas_estimativa || projeto.vidas_impactadas || 0;
  
  const porcentagem = meta > 0 ? Math.min(100, (valorArrecadado / meta) * 100) : 0;
  
  const statusAtual = (projeto.status ?? 'rascunho') as StatusProjeto;
  
  const statusClass = {
    aprovado: styles.statusAprovado,
    em_analise: styles.statusEmAnalise,
    rascunho: styles.statusRascunho,
    reprovado: styles.statusReprovado,
    submetido: styles.statusRascunho,
  }[statusAtual] || styles.statusRascunho;

  useEffect(() => {
    function lidarComCliqueFora(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuAberto(false);
      }
    }
    if (menuAberto) {
      document.addEventListener('mousedown', lidarComCliqueFora);
    }
    return () => document.removeEventListener('mousedown', lidarComCliqueFora);
  }, [menuAberto]);

  async function selecionarStatus(novoStatus: StatusProjeto) {
    if (novoStatus === statusAtual) {
      setMenuAberto(false);
      botaoRef.current?.focus();
      return;
    }

    setSalvando(true);
    setErroStatus(null);
    setMenuAberto(false);

    try {
      if (onMudarStatus) {
        await onMudarStatus(projeto, novoStatus);
      }
    } catch {
      setErroStatus('Falha ao alterar o status.');
    } finally {
      setSalvando(false);
      botaoRef.current?.focus();
    }
  }

  function lidarComTeclado(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'Escape' && menuAberto) {
      setMenuAberto(false);
      botaoRef.current?.focus();
    }
    if (e.key === 'ArrowDown' && !menuAberto) {
      e.preventDefault();
      setMenuAberto(true);
      setTimeout(() => {
        const primeiro = containerRef.current?.querySelector('[role="option"]') as HTMLElement;
        primeiro?.focus();
      }, 0);
    }
  }

  function lidarComTecladoOpcao(e: React.KeyboardEvent<HTMLLIElement>, indiceAtual: number) {
    const total = STATUS_LISTA.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const proximo = (indiceAtual + 1) % total;
      (containerRef.current?.querySelectorAll('[role="option"]')[proximo] as HTMLElement)?.focus();
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const anterior = (indiceAtual - 1 + total) % total;
      (containerRef.current?.querySelectorAll('[role="option"]')[anterior] as HTMLElement)?.focus();
    }
    if (e.key === 'Escape') {
      setMenuAberto(false);
      botaoRef.current?.focus();
    }
  }

  return (
    <article className={styles.projectCard}>
      <header className={styles.header}>
        <div className={styles.titleWrapper}>
          <h3 className={styles.title}>{projeto.titulo}</h3>
          <span className={styles.category}>{projeto.area_atuacao || 'Sem categoria'}</span>
        </div>
        
        <div className={styles.headerActions}>
          {onMudarStatus ? (
            <div className={styles.statusContainer} ref={containerRef}>
              <button
                ref={botaoRef}
                type="button"
                className={`${styles.statusSelect} ${statusClass}`}
                onClick={() => setMenuAberto(!menuAberto)}
                onKeyDown={lidarComTeclado}
                disabled={salvando}
                aria-haspopup="listbox"
                aria-expanded={menuAberto}
                title="Alterar status de triagem"
              >
                {salvando ? 'Salvando...' : STATUS_LISTA.find(s => s.valor === statusAtual)?.label || statusAtual}
                {!salvando && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6"/>
                  </svg>
                )}
              </button>

              {menuAberto && (
                <ul className={styles.statusDropdown} role="listbox">
                  {STATUS_LISTA.map((opcao, index) => (
                    <li
                      key={opcao.valor}
                      role="option"
                      aria-selected={statusAtual === opcao.valor}
                      tabIndex={-1}
                      className={styles.statusOption}
                      onClick={() => selecionarStatus(opcao.valor)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') selecionarStatus(opcao.valor);
                        else lidarComTecladoOpcao(e, index);
                      }}
                    >
                      {opcao.label}
                    </li>
                  ))}
                </ul>
              )}
              {erroStatus && <span className={styles.statusErro}>{erroStatus}</span>}
            </div>
          ) : (
            <span className={`${styles.statusSelect} ${statusClass}`}>
              {STATUS_LISTA.find(s => s.valor === statusAtual)?.label || statusAtual}
            </span>
          )}

          {onEditar && (
            <button
              type="button"
              className={styles.btnEditIcon}
              onClick={() => onEditar(projeto)}
              title="Editar projeto"
              aria-label="Editar projeto"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </button>
          )}
        </div>
      </header>

      <p className={styles.metaInfo}>
        {projeto.cidade || 'Cidade'}, {projeto.estado || 'UF'} 
        {publico > 0 && ` · ${publico.toLocaleString('pt-BR')} pessoas`}
      </p>

      <section className={styles.progressSection}>
        <div 
          className={styles.progressBarWrapper}
          role="progressbar" 
          aria-valuenow={Math.round(porcentagem)} 
          aria-valuemin={0} 
          aria-valuemax={100}
          aria-label={`${Math.round(porcentagem)}% da meta alcançada`}
        >
          <div 
            className={styles.progressBarFill} 
            style={{ width: `${porcentagem}%` }} 
          />
        </div>
        <div className={styles.progressLabels}>
          <span><strong>{formatarMoeda(valorArrecadado)}</strong> arrecadados</span>
          <span>Meta: {formatarMoeda(meta)}</span>
        </div>
      </section>

      <button 
        type="button" 
        className={styles.btnDetails}
        onClick={() => onVerDetalhes(projeto)}
      >
        Ver detalhes
      </button>
    </article>
  );
}
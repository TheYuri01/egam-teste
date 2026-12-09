'use client';

import { useEffect, useState } from 'react';
import type { Projeto, StatusProjeto } from '@/types/projeto';
import { STATUS_LABEL } from '@/types/projeto';
import { abrirRelatorio } from '@/lib/relatorio';
import { abrirDocumento, listarDocumentosDoProjeto, type Documento } from '@/lib/documentos';
import styles from './ProjetoDetalhe.module.css';

interface LeiResumo {
  id: number;
  nome: string;
}

interface ProjetoDetalheProps {
  projeto: Projeto;
  leis?: LeiResumo[];
  base?: string;
  onExcluir?: (projeto: Projeto) => void;
}

function formatarMoeda(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(valor: string | null | undefined): string {
  if (!valor) return '—';
  const apenasData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (apenasData) {
    const [, ano, mes, dia] = apenasData;
    return `${dia}/${mes}/${ano}`;
  }
  const data = new Date(valor);
  return isNaN(data.getTime()) ? valor : data.toLocaleDateString('pt-BR');
}

function formatarTexto(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined || valor === '') return 'Não informado';
  return String(valor);
}

export function ProjetoDetalhe({ projeto, leis = [], base = '/projetos', onExcluir }: ProjetoDetalheProps) {
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [erroDocs, setErroDocs] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    setLoadingDocs(true);
    setErroDocs(null);

    listarDocumentosDoProjeto(projeto.id, base)
      .then((docs) => {
        if (ativo) setDocumentos(docs);
      })
      .catch((err: Error) => {
        if (ativo) setErroDocs(err.message);
      })
      .finally(() => {
        if (ativo) setLoadingDocs(false);
      });

    return () => { ativo = false; };
  }, [projeto.id, base]);

  const statusLabel = STATUS_LABEL[projeto.status as StatusProjeto] ?? projeto.status ?? '—';
  const lei = leis.find((l) => l.id === projeto.lei_incentivo_id);
  const leiTexto = lei ? lei.nome : projeto.lei_incentivo_id ? `ID ${projeto.lei_incentivo_id}` : 'Não informada';

  return (
    <div className={styles.detalheContainer}>
      
      <header className={styles.headerAcoes}>
        <div>
          {onExcluir && base === '/projetos' && (
            <button
              type="button"
              className={styles.btnExcluir}
              onClick={() => onExcluir(projeto)}
            >
              Excluir Projeto
            </button>
          )}
        </div>
        <button type="button" className="button button--cyan" onClick={() => abrirRelatorio(projeto, leis)}>
          Gerar relatório (PDF)
        </button>
      </header>

      <Secao titulo="1. Identificação">
        <Campo label="Status" valor={statusLabel} />
        <Campo label="Protocolo" valor={formatarTexto(projeto.protocolo)} />
        <Campo label="Área de atuação" valor={formatarTexto(projeto.area_atuacao)} />
        <Campo label="Lei de incentivo" valor={leiTexto} />
        <Campo label="Ranking" valor={projeto.classificacao_ranking !== null ? `${projeto.classificacao_ranking}/5` : '—'} />
        <Campo label="Tags" valor={formatarTexto(projeto.tags)} />
      </Secao>

      <Secao titulo="2. Descrição">
        <CampoLongo label="Resumo executivo" valor={projeto.objetivo} />
        <CampoLongo label="Finalidade e impacto" valor={projeto.impacto_social} />
        <CampoLongo label="Justificativa do pedido" valor={projeto.justificativa_pedido} />
      </Secao>

      <Secao titulo="3. Organização (OSC)">
        <Campo label="Razão social" valor={formatarTexto(projeto.razao_social)} />
        <Campo label="CNPJ" valor={formatarTexto(projeto.cnpj)} />
        <Campo label="Tipo de entidade" valor={formatarTexto(projeto.tipo_entidade)} />
        <Campo label="Cidade / UF" valor={`${formatarTexto(projeto.cidade)} / ${formatarTexto(projeto.estado)}`} />
        <Campo label="Responsável" valor={formatarTexto(projeto.nome_responsavel)} />
        <Campo label="E-mail de contato" valor={formatarTexto(projeto.email_contato)} />
        <Campo label="Telefone" valor={formatarTexto(projeto.telefone)} />
        <Campo label="Site" valor={formatarTexto(projeto.site_url)} />
        <CampoLongo label="Sobre a instituição" valor={projeto.sobre_instituicao} />
      </Secao>

      <Secao titulo="4. Financeiro">
        <Campo label="Valor total" valor={formatarMoeda(projeto.valor_total)} />
        <Campo label="Valor solicitado" valor={formatarMoeda(projeto.valor_solicitado)} />
        <Campo label="Valor aprovado" valor={formatarMoeda(projeto.valor_aprovado)} />
        <Campo label="Teto de captação" valor={formatarMoeda(projeto.teto_captacao)} />
      </Secao>

      <Secao titulo="5. Impacto">
        <Campo label="Vidas impactadas" valor={formatarTexto(projeto.vidas_impactadas ?? projeto.pessoas_alcancadas_estimativa)} />
        <Campo label="Pessoas alcançadas (estimativa)" valor={formatarTexto(projeto.pessoas_alcancadas_estimativa)} />
        <Campo label="Pessoas alcançadas (comprovadas)" valor={formatarTexto(projeto.pessoas_alcancadas_comprovadas)} />
      </Secao>

      <Secao titulo="6. Avaliação">
        <Campo label="Avaliador (ID)" valor={formatarTexto(projeto.avaliador_id)} />
        <CampoLongo label="Parecer técnico" valor={projeto.parecer_tecnico} />
      </Secao>

      <Secao titulo="7. Cronograma">
        <Campo label="Submissão" valor={formatarData(projeto.data_submissao)} />
        <Campo label="Última atualização" valor={formatarData(projeto.data_atualizacao)} />
        <Campo label="Início da análise" valor={formatarData(projeto.data_inicio_analise)} />
        <Campo label="Fim da análise" valor={formatarData(projeto.data_fim_analise)} />
        <Campo label="Início da execução" valor={formatarData(projeto.data_inicio_execucao)} />
        <Campo label="Fim da execução" valor={formatarData(projeto.data_fim_execucao)} />
      </Secao>

      <section className={styles.secao}>
        <h3 className={styles.tituloSecao}>8. Documentos</h3>
        
        {loadingDocs && <p className={styles.aviso}>Carregando documentos...</p>}
        {erroDocs && <p className={styles.erro}>{erroDocs}</p>}
        
        {!loadingDocs && !erroDocs && documentos.length === 0 && (
          <p className={styles.aviso}>Nenhum documento anexado.</p>
        )}
        
        {!loadingDocs && !erroDocs && documentos.length > 0 && (
          <div className={styles.docContainer}>
            {documentos.map((doc) => (
              <div key={doc.id} className={styles.docItem}>
                <div className={styles.docInfo}>
                  <span>{doc.nome_original}</span>
                  {doc.tamanho_bytes ? (
                    <span className={styles.docTamanho}>({Math.round(doc.tamanho_bytes / 1024)} KB)</span>
                  ) : null}
                </div>
                <div className={styles.docAcoes}>
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => abrirDocumento(projeto.id, doc.id, base).catch((err: Error) => alert(err.message))}
                  >
                    Abrir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className={styles.secao}>
      <h3 className={styles.tituloSecao}>{titulo}</h3>
      <dl className={styles.grid}>
        {children}
      </dl>
    </section>
  );
}

function Campo({ label, valor }: { label: string; valor: string }) {
  return (
    <div className={styles.campo}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.valor}>{valor}</dd>
    </div>
  );
}

function CampoLongo({ label, valor }: { label: string; valor: string | null }) {
  return (
    <div className={styles.campoLongo}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.valor}>{formatarTexto(valor)}</dd>
    </div>
  );
}
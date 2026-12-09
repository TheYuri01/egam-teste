'use client';

import { useEffect, useState, useRef } from 'react';
import { API_URL } from '@/lib/sessao';
import { enviarDocumento, validarPdf, listarDocumentosDoProjeto, abrirDocumento, type Documento } from '@/lib/documentos';
import type { Projeto } from '@/types/projeto';
import styles from './ProjetoForm.module.css';

interface ProjetoFormProps {
  onSuccess?: () => void;
  projeto?: Projeto;
  rota?: string;
  cnpjFixo?: string;
  categorias?: string[];
}

interface Lei {
  id: number;
  nome: string;
}

const TIPOS_ENTIDADE = ['Associação', 'Fundação', 'OSCIP', 'Outro'];

const FORM_INICIAL = {
  titulo: '', area_atuacao: '', objetivo: '', impacto_social: '', estado: '', cidade: '',
  razao_social: '', tipo_entidade: 'Associação', cnpj: '', nome_responsavel: '', email_contato: '',
  telefone: '', site_url: '', sobre_instituicao: '', valor_total: '', teto_captacao: '',
  valor_solicitado: '', justificativa_pedido: '', pessoas_alcancadas_estimativa: '',
  pessoas_alcancadas_comprovadas: '', data_inicio_analise: '', data_fim_analise: '',
  data_inicio_execucao: '', data_fim_execucao: '', tags: '', classificacao_ranking: '',
};

type NomeCampo = keyof typeof FORM_INICIAL;
type Valores = Record<NomeCampo, string>;

function formatarCnpj(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 14);
  let r = d.slice(0, 2);
  if (d.length > 2) r += `.${d.slice(2, 5)}`;
  if (d.length > 5) r += `.${d.slice(5, 8)}`;
  if (d.length > 8) r += `/${d.slice(8, 12)}`;
  if (d.length > 12) r += `-${d.slice(12, 14)}`;
  return r;
}

function numero(valor: string): number | null {
  return valor.trim() ? Number(valor) : null;
}

function inteiro(valor: string): number | null {
  return valor.trim() ? parseInt(valor, 10) : null;
}

function texto(valor: string): string | null {
  return valor.trim() ? valor.trim() : null;
}

function valoresIniciais(projeto?: Projeto): Valores {
  if (!projeto) return { ...FORM_INICIAL };
  const origem = projeto as unknown as Record<string, unknown>;
  const valores = {} as Valores;

  (Object.keys(FORM_INICIAL) as NomeCampo[]).forEach((campo) => {
    const v = origem[campo];
    valores[campo] = v === null || v === undefined ? '' : String(v);
  });

  valores.cnpj = formatarCnpj(valores.cnpj);
  if (!valores.tipo_entidade) valores.tipo_entidade = 'Associação';
  return valores;
}

export default function ProjetoForm({ onSuccess, projeto, rota = '/projetos', cnpjFixo, categorias = [] }: ProjetoFormProps) {
  const modoEdicao = !!projeto;
  const [step, setStep] = useState<1 | 2>(1);
  
  const [form, setForm] = useState<Valores>(() => {
    const v = valoresIniciais(projeto);
    if (cnpjFixo) v.cnpj = formatarCnpj(cnpjFixo);
    return v;
  });

  const [leis, setLeis] = useState<Lei[]>([]);
  const [nomeLei, setNomeLei] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [enviandoDoc, setEnviandoDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const token = localStorage.getItem('igam_token');
    fetch(`${API_URL}/projetos/leis-incentivo`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error('Não foi possível carregar as leis.');
        return res.json() as Promise<Lei[]>;
      })
      .then((data) => {
        setLeis(data);
        if (projeto?.lei_incentivo_id) {
          const leiEncontrada = data.find((l) => l.id === projeto.lei_incentivo_id);
          if (leiEncontrada) setNomeLei(leiEncontrada.nome);
        }
      })
      .catch((err: Error) => setErro(err.message));

    if (modoEdicao && projeto) {
      listarDocumentosDoProjeto(projeto.id, rota)
        .then(setDocumentos)
        .catch((err) => console.error('Erro ao carregar documentos:', err));
    }
  }, [modoEdicao, projeto, rota]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    const campo = name as NomeCampo;

    if (campo === 'cnpj' && cnpjFixo) return;
    const valorFinal = campo === 'cnpj' ? formatarCnpj(value) : value;
    setForm((prev) => ({ ...prev, [campo]: valorFinal }));
  }

  async function handleUploadDocumento(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !projeto) return;
    const msg = validarPdf(file);
    if (msg) { alert(msg); return; }

    setEnviandoDoc(true);
    try {
      await enviarDocumento(projeto.id, file, rota);
      setDocumentos(await listarDocumentosDoProjeto(projeto.id, rota));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setEnviandoDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleExcluirDocumento(docId: number) {
    if (!projeto) return;
    if (!confirm('Tem certeza que deseja excluir este documento?')) return;
    try {
      const token = localStorage.getItem('igam_token');
      const res = await fetch(`${API_URL}${rota}/${projeto.id}/documentos/${docId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Erro ao excluir documento.');
      setDocumentos(await listarDocumentosDoProjeto(projeto.id, rota));
    } catch (err: any) {
      alert(err.message);
    }
  }

  function validarEtapa1(): string | null {
    const obrigatorios: [NomeCampo, string][] = [
      ['titulo', 'Nome do projeto'], ['area_atuacao', 'Categoria ou tipo'], ['objetivo', 'Resumo executivo'],
      ['impacto_social', 'Finalidade e impacto'], ['estado', 'Estado'], ['cidade', 'Cidade'],
      ['razao_social', 'Instituição proponente'], ['cnpj', 'CNPJ'], ['nome_responsavel', 'Nome do contato'],
      ['email_contato', 'E-mail institucional'],
    ];

    for (const [campo, nome] of obrigatorios) {
      if (!form[campo].trim()) return `Preencha o campo: ${nome}.`;
    }
    if (form.cnpj.replace(/\D/g, '').length !== 14) return 'CNPJ inválido. Digite os 14 números.';
    if (!nomeLei.trim()) return 'Preencha o campo: Lei aplicável.';
    if (!leis.some((l) => l.nome === nomeLei)) return 'Selecione uma lei válida da lista.';
    return null;
  }

  function validarEtapa2(): string | null {
    const obrigatorios: [NomeCampo, string][] = [
      ['valor_total', 'Valor total do projeto'], ['valor_solicitado', 'Valor solicitado pelo IGAM'],
      ['justificativa_pedido', 'Justificativa do pedido'],
    ];

    for (const [campo, nome] of obrigatorios) {
      if (!form[campo].trim()) return `Preencha o campo: ${nome}.`;
    }

    const solicitado = Number(form.valor_solicitado);
    const teto = Number(form.teto_captacao);
    if (teto > 0 && solicitado > teto) return 'O valor solicitado não pode ser maior que o teto de captação.';

    if (form.data_inicio_analise && form.data_fim_analise && form.data_fim_analise < form.data_inicio_analise)
      return 'A data final da análise não pode ser anterior à data inicial.';
    if (form.data_inicio_execucao && form.data_fim_execucao && form.data_fim_execucao < form.data_inicio_execucao)
      return 'A data final da execução não pode ser anterior à data inicial.';

    if (form.classificacao_ranking) {
      const rank = Number(form.classificacao_ranking);
      if (isNaN(rank) || rank < 0 || rank > 5) return 'A classificação deve ser um número entre 0 e 5.';
    }
    return null;
  }

  function montarPayload() {
    const leiSelecionada = leis.find((l) => l.nome === nomeLei);
    return {
      titulo: form.titulo.trim(), area_atuacao: form.area_atuacao.trim(),
      lei_incentivo_id: leiSelecionada ? leiSelecionada.id : null,
      objetivo: texto(form.objetivo), impacto_social: texto(form.impacto_social),
      estado: texto(form.estado), cidade: texto(form.cidade), razao_social: texto(form.razao_social),
      tipo_entidade: form.tipo_entidade, cnpj: form.cnpj, nome_responsavel: texto(form.nome_responsavel),
      email_contato: texto(form.email_contato), telefone: texto(form.telefone), site_url: texto(form.site_url),
      sobre_instituicao: texto(form.sobre_instituicao), valor_total: numero(form.valor_total),
      teto_captacao: numero(form.teto_captacao), valor_solicitado: numero(form.valor_solicitado),
      justificativa_pedido: texto(form.justificativa_pedido),
      pessoas_alcancadas_estimativa: inteiro(form.pessoas_alcancadas_estimativa),
      pessoas_alcancadas_comprovadas: inteiro(form.pessoas_alcancadas_comprovadas),
      data_inicio_analise: form.data_inicio_analise || null, data_fim_analise: form.data_fim_analise || null,
      data_inicio_execucao: form.data_inicio_execucao || null, data_fim_execucao: form.data_fim_execucao || null,
      tags: texto(form.tags), classificacao_ranking: form.classificacao_ranking ? Number(form.classificacao_ranking) : null,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const msg = validarEtapa2();
    if (msg) { setErro(msg); return; }

    setLoading(true); setErro(null);
    try {
      const token = localStorage.getItem('igam_token');
      const cabecalhos = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

      if (modoEdicao && projeto) {
        const response = await fetch(`${API_URL}${rota}/${projeto.id}`, {
          method: 'PATCH', headers: cabecalhos, body: JSON.stringify(montarPayload()),
        });
        if (response.status === 401) { window.location.href = '/login'; return; }
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Erro ao atualizar o projeto.');
        alert('Projeto atualizado com sucesso!'); onSuccess?.(); return;
      }

      const response = await fetch(`${API_URL}${rota}`, {
        method: 'POST', headers: cabecalhos, body: JSON.stringify(montarPayload()),
      });
      if (response.status === 401) { window.location.href = '/login'; return; }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Erro ao cadastrar o projeto.');

      const projetoId: number | undefined = data.data?.id;
      if (arquivo && projetoId) {
        try { await enviarDocumento(projetoId, arquivo, rota); } 
        catch (errArquivo: any) { alert(`Projeto cadastrado, mas o anexo não foi enviado: ${errArquivo.message}`); }
      }
      alert('Projeto cadastrado com sucesso!'); onSuccess?.();
    } catch (err: any) {
      setErro(err.message || 'Erro ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      {step === 1 && (
        <>
          <Secao titulo="Identificação do Projeto">
            <Bloco label="Nome do projeto" id="titulo" obrigatorio>
              <input id="titulo" name="titulo" className={styles.input} value={form.titulo} onChange={handleChange} placeholder="Insira o nome do projeto" />
            </Bloco>
            <Bloco label="Categoria ou tipo" id="area_atuacao" obrigatorio>
              <input id="area_atuacao" name="area_atuacao" className={styles.input} value={form.area_atuacao} onChange={handleChange} list="categorias-sugeridas" placeholder="Digite ou selecione" />
              <datalist id="categorias-sugeridas">
                {categorias.map((cat) => <option key={cat} value={cat} />)}
              </datalist>
            </Bloco>
            <Bloco label="Resumo executivo" id="objetivo" obrigatorio larga>
              <textarea id="objetivo" name="objetivo" className={styles.textarea} value={form.objetivo} onChange={handleChange} rows={3} maxLength={500} placeholder="Breve descrição..." />
            </Bloco>
            <Bloco label="Finalidade e impacto" id="impacto_social" obrigatorio larga>
              <textarea id="impacto_social" name="impacto_social" className={styles.textarea} value={form.impacto_social} onChange={handleChange} rows={3} maxLength={500} placeholder="Finalidade e impacto..." />
            </Bloco>
            <Bloco label="Estado" id="estado" obrigatorio>
              <input id="estado" name="estado" className={styles.input} value={form.estado} onChange={handleChange} placeholder="Ex: SC" />
            </Bloco>
            <Bloco label="Cidade" id="cidade" obrigatorio>
              <input id="cidade" name="cidade" className={styles.input} value={form.cidade} onChange={handleChange} placeholder="Ex: Criciúma" />
            </Bloco>
            <Bloco label="Lei aplicável" id="nomeLei" obrigatorio larga>
              <input id="nomeLei" type="text" className={styles.input} value={nomeLei} onChange={(e) => setNomeLei(e.target.value)} list="leis-sugeridas" placeholder="Digite ou selecione uma lei" />
              <datalist id="leis-sugeridas">
                {leis.map((lei) => <option key={lei.id} value={lei.nome} />)}
              </datalist>
            </Bloco>
            {!modoEdicao && (
              <Bloco label="PDF do projeto (opcional)" id="arquivo" larga>
                <input id="arquivo" type="file" className={styles.input} accept="application/pdf" onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (!file) { setArquivo(null); return; }
                  const msg = validarPdf(file);
                  if (msg) { setErro(msg); setArquivo(null); e.target.value = ''; return; }
                  setErro(null); setArquivo(file);
                }} />
                {arquivo && <span className={styles.arquivoInfo}>{arquivo.name}</span>}
              </Bloco>
            )}
          </Secao>

          <Secao titulo="Proponente">
            <Bloco label="Instituição proponente" id="razao_social" obrigatorio>
              <input id="razao_social" name="razao_social" className={styles.input} value={form.razao_social} onChange={handleChange} placeholder="Nome da instituição" />
            </Bloco>
            <Bloco label="Tipo de entidade" id="tipo_entidade" obrigatorio>
              <select id="tipo_entidade" name="tipo_entidade" className={styles.select} value={form.tipo_entidade} onChange={handleChange}>
                {TIPOS_ENTIDADE.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Bloco>
            <Bloco label="CNPJ" id="cnpj" obrigatorio>
              <input id="cnpj" name="cnpj" className={`${styles.input} ${cnpjFixo ? styles.inputTravado : ''}`} value={form.cnpj} onChange={handleChange} readOnly={!!cnpjFixo} placeholder="00.000.000/0000-00" />
            </Bloco>
            <Bloco label="Nome do contato" id="nome_responsavel" obrigatorio>
              <input id="nome_responsavel" name="nome_responsavel" className={styles.input} value={form.nome_responsavel} onChange={handleChange} placeholder="Nome do responsável" />
            </Bloco>
            <Bloco label="E-mail institucional" id="email_contato" obrigatorio>
              <input id="email_contato" type="email" name="email_contato" className={styles.input} value={form.email_contato} onChange={handleChange} placeholder="contato@instituicao.org" />
            </Bloco>
            <Bloco label="Telefone" id="telefone">
              <input id="telefone" name="telefone" className={styles.input} value={form.telefone} onChange={handleChange} placeholder="(00) 00000-0000" />
            </Bloco>
            <Bloco label="Site / perfil institucional" id="site_url" larga>
              <input id="site_url" type="url" name="site_url" className={styles.input} value={form.site_url} onChange={handleChange} placeholder="https://" />
            </Bloco>
            <Bloco label="Sobre a instituição" id="sobre_instituicao" larga>
              <textarea id="sobre_instituicao" name="sobre_instituicao" className={styles.textarea} value={form.sobre_instituicao} onChange={handleChange} rows={3} maxLength={500} placeholder="Descreva a instituição..." />
            </Bloco>
          </Secao>

          {modoEdicao && (
            <Secao titulo="Documentos">
              <div className={styles.blocoLargo}>
                {documentos.length === 0 ? (
                  <p className={styles.arquivoInfo}>Nenhum documento anexado.</p>
                ) : (
                  <div className={styles.docLista}>
                    {documentos.map((doc) => (
                      <div key={doc.id} className={styles.docItem}>
                        <span>{doc.nome_original}</span>
                        <div className={styles.docAcoes}>
                          <button type="button" className="button button--secondary" onClick={() => abrirDocumento(projeto.id, doc.id, rota).catch((err: Error) => alert(err.message))}>Abrir</button>
                          <button type="button" className="button button--secondary" onClick={() => handleExcluirDocumento(doc.id)} style={{ color: 'var(--danger)' }}>Excluir</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div>
                  <input type="file" accept="application/pdf" ref={fileInputRef} onChange={handleUploadDocumento} className={styles.fileInputHidden} id="upload-documento" />
                  <label htmlFor="upload-documento" className={styles.uploadLabel}>
                    {enviandoDoc ? 'Enviando...' : 'Anexar novo PDF'}
                  </label>
                </div>
              </div>
            </Secao>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <Secao titulo="Financeiro">
            <Bloco label="Valor total do projeto" id="valor_total" obrigatorio>
              <input id="valor_total" type="number" step="0.01" min="0" name="valor_total" className={styles.input} value={form.valor_total} onChange={handleChange} placeholder="R$ 0,00" />
            </Bloco>
            <Bloco label="Teto autorizado para captação" id="teto_captacao">
              <input id="teto_captacao" type="number" step="0.01" min="0" name="teto_captacao" className={styles.input} value={form.teto_captacao} onChange={handleChange} placeholder="R$ 0,00" />
            </Bloco>
            <Bloco label="Valor solicitado pelo IGAM" id="valor_solicitado" obrigatorio>
              <input id="valor_solicitado" type="number" step="0.01" min="0" name="valor_solicitado" className={styles.input} value={form.valor_solicitado} onChange={handleChange} placeholder="R$ 0,00" />
            </Bloco>
            <Bloco label="Tags" id="tags">
              <input id="tags" name="tags" className={styles.input} value={form.tags} onChange={handleChange} placeholder="Ex: educação, jovens" />
            </Bloco>
            <Bloco label="Justificativa do pedido" id="justificativa_pedido" obrigatorio larga>
              <textarea id="justificativa_pedido" name="justificativa_pedido" className={styles.textarea} value={form.justificativa_pedido} onChange={handleChange} rows={3} maxLength={500} placeholder="Motivo da solicitação..." />
            </Bloco>
          </Secao>

          <Secao titulo="Avaliação">
            <Bloco label="Classificação (ranking)" id="classificacao_ranking">
              <input id="classificacao_ranking" type="number" name="classificacao_ranking" className={styles.input} value={form.classificacao_ranking} onChange={handleChange} min="0" max="5" step="1" placeholder="0 a 5" />
            </Bloco>
          </Secao>

          <Secao titulo="Impacto">
            <Bloco label="Pessoas alcançadas (estimativa)" id="pessoas_alcancadas_estimativa">
              <input id="pessoas_alcancadas_estimativa" type="number" min="0" name="pessoas_alcancadas_estimativa" className={styles.input} value={form.pessoas_alcancadas_estimativa} onChange={handleChange} placeholder="Ex: 2500" />
            </Bloco>
            <Bloco label="Pessoas alcançadas (comprovadas)" id="pessoas_alcancadas_comprovadas">
              <input id="pessoas_alcancadas_comprovadas" type="number" min="0" name="pessoas_alcancadas_comprovadas" className={styles.input} value={form.pessoas_alcancadas_comprovadas} onChange={handleChange} placeholder="Ex: 2500" />
            </Bloco>
          </Secao>

          <Secao titulo="Cronograma">
            <Bloco label="Início da análise" id="data_inicio_analise">
              <input id="data_inicio_analise" type="date" name="data_inicio_analise" className={styles.input} value={form.data_inicio_analise} onChange={handleChange} />
            </Bloco>
            <Bloco label="Fim da análise" id="data_fim_analise">
              <input id="data_fim_analise" type="date" name="data_fim_analise" className={styles.input} value={form.data_fim_analise} onChange={handleChange} />
            </Bloco>
            <Bloco label="Início da execução" id="data_inicio_execucao">
              <input id="data_inicio_execucao" type="date" name="data_inicio_execucao" className={styles.input} value={form.data_inicio_execucao} onChange={handleChange} />
            </Bloco>
            <Bloco label="Fim da execução" id="data_fim_execucao">
              <input id="data_fim_execucao" type="date" name="data_fim_execucao" className={styles.input} value={form.data_fim_execucao} onChange={handleChange} />
            </Bloco>
          </Secao>
        </>
      )}

      {erro && <p className={`form-error ${styles.erro}`}>{erro}</p>}

      {step === 1 ? (
        <div className={styles.acoes}>
          <button type="button" className="button button--cyan" onClick={() => { const m = validarEtapa1(); if (m) setErro(m); else { setErro(null); setStep(2); } }}>
            Continuar: Financeiro e Cronograma
          </button>
        </div>
      ) : (
        <div className={`${styles.acoes} ${styles.acoesDuasColunas}`}>
          <button type="button" className="button button--secondary" onClick={() => { setErro(null); setStep(1); }}>Voltar</button>
          <button type="submit" className="button button--cyan" disabled={loading}>
            {loading ? 'Salvando...' : modoEdicao ? 'Salvar alterações' : 'Cadastrar Projeto'}
          </button>
        </div>
      )}
    </form>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className={styles.secao}>
      <h3 className={styles.secaoTitulo}>{titulo}</h3>
      <div className={styles.grid}>
        {children}
      </div>
    </section>
  );
}

function Bloco({ label, id, obrigatorio, larga, children }: { label: string; id: string; obrigatorio?: boolean; larga?: boolean; children: React.ReactNode; }) {
  return (
    <div className={`${styles.bloco} ${larga ? styles.blocoLargo : ''}`}>
      <label htmlFor={id} className={styles.label}>
        {label}{obrigatorio ? ' *' : ''}
      </label>
      {children}
    </div>
  );
}
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { API_URL } from '@/lib/sessao';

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
    const soma = base
      .split('')
      .reduce((total, digito, indice) => total + Number(digito) * pesos[indice], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  }

  const dv1 = calcular(digitos.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const dv2 = calcular(digitos.slice(0, 12) + dv1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return dv1 === Number(digitos[12]) && dv2 === Number(digitos[13]);
}

export default function CadastrarOngPage() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  async function enviarCadastro(evento: React.FormEvent) {
    evento.preventDefault();
    setErro('');
    setSucesso('');

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();
    const digitos = apenasDigitos(cnpj);

    if (!nomeLimpo) { setErro('Informe a razão social da ONG.'); return; }
    if (!emailLimpo) { setErro('Informe o e-mail institucional.'); return; }
    if (!cnpjValido(digitos)) { setErro('Informe um CNPJ válido.'); return; }
    if (senha.length < 6) { setErro('A senha deve ter pelo menos 6 caracteres.'); return; }
    if (senha !== confirmarSenha) { setErro('As senhas não coincidem.'); return; }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/register-ong`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: nomeLimpo, email: emailLimpo, cnpj: digitos, senha }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não foi possível concluir o cadastro.');

      setSucesso(data.message ?? 'Cadastro enviado. Aguarde a liberação do IGAM.');
      setNome('');
      setEmail('');
      setCnpj('');
      setSenha('');
      setConfirmarSenha('');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao enviar o cadastro.');
    } finally {
      setLoading(false);
    }
  }

 const temaClaro = {
    '--background': '#E6ECF2',
    '--foreground': '#1F2937',
    '--card': '#FFFFFF',
    '--border': '#E3E8EF',
    '--text-muted': '#6B7280',
    '--text-subtle': '#9CA3AF',
  } as React.CSSProperties;

  const inputStyle = {
    backgroundColor: '#F8FAFC',
    border: '1px solid #D1D5DB',
    color: '#1F2937',
  };

  if (sucesso) {
    return (
      <main style={{ ...temaClaro, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', padding: '32px 20px' }}>
        <section className="page-content-box" style={{ maxWidth: '480px', width: '100%', textAlign: 'center', backgroundColor: 'var(--card)' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '12px', color: 'var(--foreground)' }}>Cadastro enviado</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>{sucesso}</p>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Você poderá entrar no sistema assim que a equipe do IGAM liberar o acesso.</p>
          <Link href="/login" className="button button--cyan">Ir para o login</Link>
        </section>
      </main>
    );
  }

  return (
    <main style={{ ...temaClaro, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', padding: '32px 20px' }}>
      <section style={{ width: '100%', maxWidth: '460px' }}>
        <header style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: 700, marginBottom: '8px', color: 'var(--foreground)' }}>Cadastro de ONG</h1>
        </header>

        {erro && <div className="form-error" role="alert" style={{ marginBottom: '16px' }}>{erro}</div>}

        <form onSubmit={enviarCadastro} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="nome" style={{ color: 'var(--foreground)' }}>Razão social</label>
            <input id="nome" type="text" autoComplete="organization" value={nome} onChange={(e) => setNome(e.target.value)} required disabled={loading} maxLength={150} placeholder="Nome oficial da ONG" style={inputStyle} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email" style={{ color: 'var(--foreground)' }}>E-mail institucional</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading} placeholder="contato@ong.org.br" style={inputStyle} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cnpj" style={{ color: 'var(--foreground)' }}>CNPJ</label>
            <input id="cnpj" type="text" inputMode="numeric" autoComplete="off" value={cnpj} onChange={(e) => setCnpj(formatarCnpj(apenasDigitos(e.target.value)))} required disabled={loading} maxLength={18} placeholder="00.000.000/0000-00" style={inputStyle} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="senha" style={{ color: 'var(--foreground)' }}>Senha (mínimo de 6 caracteres)</label>
            <input id="senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required disabled={loading} minLength={6} placeholder="Crie uma senha" style={inputStyle} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirmarSenha" style={{ color: 'var(--foreground)' }}>Confirmar senha</label>
            <input id="confirmarSenha" type="password" autoComplete="new-password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} required disabled={loading} minLength={6} placeholder="Repita a senha" style={inputStyle} />
          </div>

          <button type="submit" className="button button--cyan" disabled={loading} style={{ height: '42px', marginTop: '8px' }}>
            {loading ? 'Enviando cadastro...' : 'Cadastrar ONG'}
          </button>
        </form>

        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: '24px' }}>
          Já tem acesso?{' '}
          <Link href="/login" style={{ color: '#00c4cc', fontWeight: 600 }}>Entrar</Link>
        </p>
      </section>
    </main>
  );
}
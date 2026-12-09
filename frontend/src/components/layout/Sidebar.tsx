'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Home, FolderOpen, Shield, Users, LogOut } from 'lucide-react';
import { buscarUsuarioAtual, sair, type UsuarioAtual } from '@/lib/sessao';
import styles from './Sidebar.module.css';

function getInitials(nome: string): string {
  const partes = nome.trim().split(' ').filter(Boolean);
  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  }
  return nome.substring(0, 2).toUpperCase();
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState<UsuarioAtual | null>(null);

  useEffect(() => {
    buscarUsuarioAtual().then(setUsuario);
  }, []);

  function handleLogout() {
    sair();
    router.push('/login');
  }

  // A MÁGICA ESTÁ AQUI: Verifica se a rota começa com '/ong/'
  // Assim, '/ongs' (admin) não é confundido com '/ong/projetos' (ong)
  const isOng = pathname.startsWith('/ong/');

  const adminLinks = [
    { label: 'Home', href: '/home', icon: Home },
    { label: 'Explorar Projetos', href: '/projetos', icon: FolderOpen },
    { label: 'ONGs', href: '/ongs', icon: Shield },
    { label: 'Usuários', href: '/usuarios', icon: Users },
  ];

  const ongLinks = [
    { label: 'Meus Projetos', href: '/ong/projetos', icon: FolderOpen },
  ];

  const links = isOng ? ongLinks : adminLinks;

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logoContainer}>
        <Image 
          src="/logo-igam.png" 
          alt="Logo Instituto Genésio Antônio Mendes" 
          width={446} 
          height={155} 
          className={styles.logo} 
        />
      </div>

      <div className={styles.userContainer}>
        <div className={styles.avatar}>
          {usuario ? getInitials(usuario.nome) : '--'}
        </div>
        <div className={styles.userInfo}>
          <span className={styles.userName}>{usuario?.nome ?? 'Carregando...'}</span>
          <span className={styles.userEmail}>{usuario?.email ?? ''}</span>
        </div>
      </div>

      <nav className={styles.nav}>
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href || (pathname.startsWith(link.href) && link.href !== '/');
          
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
            >
              <Icon size={18} className={styles.navIcon} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <button type="button" onClick={handleLogout} className={styles.logoutBtn}>
          <LogOut size={18} />
          Sair da Conta
        </button>
      </div>
    </aside>
  );
}
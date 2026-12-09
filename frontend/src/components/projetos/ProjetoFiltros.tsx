import { STATUS_LABEL, STATUS_PROJETO, type StatusProjeto } from '@/types/projeto';
import styles from './ProjetoFiltros.module.css';

export interface FiltrosState {
  busca: string;
  status: StatusProjeto | 'todos';
  area: string;
  leiId: string;
}

export const FILTROS_INICIAIS: FiltrosState = {
  busca: '',
  status: 'todos',
  area: '',
  leiId: '',
};

interface ProjetoFiltrosProps {
  filtros: FiltrosState;
  onChange: (filtros: FiltrosState) => void;
  leis: { id: number; nome: string; esfera: string; status: string }[];
  categorias: string[];
}

export function ProjetoFiltros({ filtros, onChange, leis, categorias }: ProjetoFiltrosProps) {
  const atualizar = (parcial: Partial<FiltrosState>) => onChange({ ...filtros, ...parcial });

  return (
    <aside className={styles.sidebar}>
      <h3 className={styles.title}>Filtros</h3>

      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="filtro-busca">Buscar</label>
        <input
          id="filtro-busca"
          type="search"
          placeholder="Nome do projeto ou ONG..."
          value={filtros.busca}
          onChange={(e) => atualizar({ busca: e.target.value })}
          className={styles.input}
        />
      </div>

      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="filtro-status">Status</label>
        <select
          id="filtro-status"
          value={filtros.status}
          onChange={(e) => atualizar({ status: e.target.value as FiltrosState['status'] })}
          className={styles.input}
        >
          <option value="todos">Todos os status</option>
          {STATUS_PROJETO.map((status) => (
            <option key={status} value={status}>{STATUS_LABEL[status]}</option>
          ))}
        </select>
      </div>

      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="filtro-lei">Lei de Incentivo</label>
        <select
          id="filtro-lei"
          value={filtros.leiId}
          onChange={(e) => atualizar({ leiId: e.target.value })}
          className={styles.input}
        >
          <option value="">Todas as leis</option>
          {leis.map((lei) => (
            <option key={lei.id} value={String(lei.id)}>{lei.nome}</option>
          ))}
        </select>
      </div>

      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="filtro-categoria">Categoria</label>
        <select
          id="filtro-categoria"
          value={filtros.area}
          onChange={(e) => atualizar({ area: e.target.value })}
          className={styles.input}
        >
          <option value="">Todas as categorias</option>
          {categorias.map((area) => (
            <option key={area} value={area}>{area}</option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={() => onChange(FILTROS_INICIAIS)}
        className={styles.btnLimpar}
      >
        Limpar Filtros
      </button>
    </aside>
  );
}
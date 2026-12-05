import { Component, computed, input, output } from '@angular/core';
import { LeyendaItem } from '../../../../core/models/sig.models';

export interface ToggleCapaItem {
  id: string;
  etiqueta: string;
  color: string;
}

const categorias: Record<string, string> = {
  administrativo: 'Administración', academico: 'Aulas y laboratorios',
  investigacion_extension: 'Investigación y extensión', tecnologia: 'Tecnología',
  servicios: 'Servicios', servicios_basicos: 'Servicios', salud_seguridad: 'Salud y seguridad',
  seguridad: 'Salud y seguridad', acceso: 'Accesos', deportivo: 'Deportes',
  area_verde: 'Áreas verdes', estacionamiento: 'Estacionamiento',
  peatonal: 'Vías peatonales', vehicular: 'Vías vehiculares',
};

@Component({
  selector: 'app-leyenda-panel',
  standalone: true,
  templateUrl: './leyenda-panel.component.html',
  styleUrl: './leyenda-panel.component.scss',
})
export class LeyendaPanelComponent {
  readonly leyenda = input<LeyendaItem[]>([]);
  readonly capasVisibles = input<Record<string, boolean>>({});
  readonly toggleCapa = output<string>();

  readonly grupos = computed(() => {
    const grupos = new Map<string, LeyendaItem[]>();
    for (const item of this.leyenda()) {
      const titulo = categorias[item.categoria] ?? (item.categoria || 'Otros símbolos').replaceAll('_', ' ');
      const grupo = grupos.get(titulo);
      if (grupo) grupo.push(item);
      else grupos.set(titulo, [item]);
    }
    return [...grupos.entries()];
  });

  readonly capasControl: ToggleCapaItem[] = [
    { id: 'centros-internos', etiqueta: 'Centros Internos', color: '#cf222e' },
    { id: 'edificios', etiqueta: 'Edificios / Módulos (2D/3D)', color: '#475569' },
    { id: 'vias', etiqueta: 'Senderos y Vías Peatonales', color: '#937b69' },
    { id: 'puntos-interes', etiqueta: 'Entradas, Extintores y Servicios', color: '#d1242f' },
    { id: 'areas', etiqueta: 'Canchas, Jardines y Parqueos', color: '#82c91e' },
    { id: 'sedes', etiqueta: 'Límites de Sede', color: '#1e40af' },
  ];
}

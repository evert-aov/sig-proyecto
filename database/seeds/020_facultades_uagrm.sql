-- 020_facultades_uagrm.sql
-- Las 18 Facultades oficiales del PDF + carreras y Centros Internos (Grupo 16)

-- =====================================================================
-- 1. LAS 18 FACULTADES OFICIALES (según página 2 de PROYECTO DE SIG 2026.pdf)
-- =====================================================================
INSERT INTO public.unidad (codigo, nombre, sigla, alias, tipo, descripcion, grupo_id) VALUES
  ('FICH',  'FACULTAD INTEGRAL DEL CHACO',                                                      'FICH',  ARRAY['Chaco','Camiri'], 'facultad', 'Facultad Integral del Chaco - Camiri', 16),
  ('FINOR', 'FACULTAD INTEGRAL DEL NORTE',                                                      'FINOR', ARRAY['Norte','Montero'], 'facultad', 'Facultad Integral del Norte - Montero', 16),
  ('FCCA',  'FACULTAD DE CIENCIAS CONTABLES, AUDITORÍA, SISTEMAS DE CONTROL DE GESTIÓN Y FINANZAS','FCCA', ARRAY['Auditoría','Contaduría'], 'facultad', 'Facultad de Ciencias Contables, Auditoría, Sistemas de Control de Gestión y Finanzas', 16),
  ('FCHDA', 'FACULTAD DE CIENCIAS DEL HÁBITAT, DISEÑO Y ARTE',                                  'FCHDA', ARRAY['Hábitat','Arquitectura'], 'facultad', 'Facultad de Ciencias del Hábitat, Diseño y Arte', 16),
  ('FHUM',  'FACULTAD DE HUMANIDADES',                                                          'FHUM',  ARRAY['Humanidades'], 'facultad', 'Facultad de Humanidades', 16),
  ('FCSH',  'FACULTAD DE CIENCIAS DE LA SALUD HUMANA',                                          'FCSH',  ARRAY['Salud Humana','Medicina'], 'facultad', 'Facultad de Ciencias de la Salud Humana', 16),
  ('FCJPS', 'FACULTAD DE CIENCIAS JURÍDICAS, POLÍTICAS, SOCIALES Y RELACIONES INTERNACIONALES', 'FCJPS', ARRAY['Derecho','Jurídicas'], 'facultad', 'Facultad de Ciencias Jurídicas, Políticas, Sociales y Relaciones Internacionales', 16),
  ('FCEE',  'FACULTAD DE CIENCIAS ECONÓMICAS Y EMPRESARIALES',                                  'FCEE',  ARRAY['Economía','Empresariales'], 'facultad', 'Facultad de Ciencias Económicas y Empresariales', 16),
  ('FCV',   'FACULTAD DE CIENCIAS VETERINARIAS',                                                'FCV',   ARRAY['Veterinaria'], 'facultad', 'Facultad de Ciencias Veterinarias', 16),
  ('FCA',   'FACULTAD DE CIENCIAS AGRÍCOLAS',                                                   'FCA',   ARRAY['Agrícola','El Vallecito'], 'facultad', 'Facultad de Ciencias Agrícolas', 16),
  ('FCET',  'FACULTAD DE CIENCIAS EXACTAS Y TECNOLOGÍA',                                        'FCET',  ARRAY['Tecnología','Exactas'], 'facultad', 'Facultad de Ciencias Exactas y Tecnología', 16),
  ('FPOL',  'FACULTAD POLITÉCNICA',                                                             'FPOL',  ARRAY['Politécnica'], 'facultad', 'Facultad Politécnica', 16),
  ('FINI',  'FACULTAD INTEGRAL DE ICHILO',                                                      'FINI',  ARRAY['Ichilo','Yapacaní'], 'facultad', 'Facultad Integral de Ichilo', 16),
  ('FICHQ', 'FACULTAD INTEGRAL CHIQUITANA',                                                     'FICHQ', ARRAY['Chiquitana','San Ignacio'], 'facultad', 'Facultad Integral Chiquitana', 16),
  ('FCFB',  'FACULTAD DE CIENCIAS FARMACÉUTICAS Y BIOQUÍMICAS',                                 'FCFB',  ARRAY['Farmacia','Bioquímica'], 'facultad', 'Facultad de Ciencias Farmacéuticas y Bioquímicas', 16),
  ('FICCT', 'FACULTAD DE INGENIERÍA EN CIENCIAS DE LA COMPUTACIÓN Y TELECOMUNICACIONES',        'FICCT', ARRAY['Computación','Sistemas','Informática'], 'facultad', 'Facultad de Ingeniería en Ciencias de la Computación y Telecomunicaciones', 16),
  ('FIVC',  'FACULTAD INTEGRAL DE LOS VALLES CRUCEÑOS',                                         'FIVC',  ARRAY['Valles','Vallegrande'], 'facultad', 'Facultad Integral de los Valles Cruceños', 16),
  ('FINE',  'FACULTAD INTEGRAL DEL NOR-ESTE',                                                   'FINE',  ARRAY['Nor-Este','San Julián'], 'facultad', 'Facultad Integral del Nor-Este', 16)
ON CONFLICT (codigo) DO NOTHING;

-- =====================================================================
-- 2. CARRERAS Y UNIDADES DE APOYO VINCULADAS A SU FACULTAD
-- =====================================================================
INSERT INTO public.unidad (codigo, nombre, sigla, alias, tipo, padre_id, descripcion, grupo_id)
SELECT v.codigo, v.nombre, v.sigla, v.alias, 'carrera', f.id, v.descripcion, 16
FROM (
  VALUES
    ('FICCT-INF',  'Ingeniería Informática',                     'INF',   ARRAY['Informática'],           'FICCT', 'Carrera de Ingeniería Informática'),
    ('FICCT-SIS',  'Ingeniería en Sistemas',                     'SIS',   ARRAY['Sistemas'],              'FICCT', 'Carrera de Ingeniería en Sistemas'),
    ('FICCT-RED',  'Ingeniería en Redes y Telecomunicaciones',   'RED',   ARRAY['Redes','Telecom'],       'FICCT', 'Carrera de Ingeniería en Redes y Telecomunicaciones'),
    ('FCET-CIV',   'Ingeniería Civil',                           'CIV',   ARRAY['Civil'],                 'FCET',  'Carrera de Ingeniería Civil'),
    ('FCET-IND',   'Ingeniería Industrial',                      'IND',   ARRAY['Industrial'],            'FCET',  'Carrera de Ingeniería Industrial'),
    ('FCEE-ADM',   'Administración de Empresas',                 'ADM',   ARRAY['Administración'],        'FCEE',  'Carrera de Administración de Empresas'),
    ('FCCA-CON',   'Contaduría Pública',                         'CON',   ARRAY['Auditoría','Contaduría'], 'FCCA', 'Carrera de Contaduría Pública'),
    ('FCHDA-ARQ',  'Arquitectura',                               'ARQ',   ARRAY['Arq'],                   'FCHDA', 'Carrera de Arquitectura'),
    ('FHUM-PSI',   'Psicología',                                 'PSI',   ARRAY['Psico'],                 'FHUM',  'Carrera de Psicología'),
    ('FCSH-MED',   'Medicina',                                   'MED',   ARRAY['Medicina'],              'FCSH',  'Carrera de Medicina'),
    ('FCJPS-DER',  'Derecho',                                    'DER',   ARRAY['Leyes','Abogacía'],      'FCJPS', 'Carrera de Derecho'),
    ('FPOL-MEC',   'Mecánica Industrial',                        'MEC',   ARRAY['Mecánica'],              'FPOL',  'Carrera de Mecánica Industrial'),
    ('FPOL-OFM',   'Ofimática',                                  'OFM',   ARRAY['Ofimática'],             'FPOL',  'Carrera de Ofimática'),
    ('FPOL-MAET',  'Ingeniería Metalúrgica y de Materiales',     'MAET',  ARRAY['Metalurgia','Materiales'],'FPOL', 'Carrera de Ingeniería Metalúrgica y de Materiales'),
    ('FPOL-ETID',  'Electricidad Industrial',                    'ETID',  ARRAY['Electricidad'],          'FPOL',  'Carrera de Electricidad Industrial'),
    ('FPOL-MAUT',  'Mecánica Automotriz',                        'MAUT',  ARRAY['Automotriz'],            'FPOL',  'Carrera de Mecánica Automotriz'),
    ('FPOL-AGMS',  'Agrimensura',                                'AGMS',  ARRAY['Agrimensura'],           'FPOL',  'Carrera de Agrimensura'),
    ('FPOL-ETCC',  'Electrónica y Telecomunicaciones',           'ETCC',  ARRAY['Electrónica'],           'FPOL',  'Carrera de Electrónica y Comunicación'),
    ('FPOL-CTCV',  'Construcción Civil',                         'CTCV',  ARRAY['Construcción Civil'],    'FPOL',  'Carrera de Construcción Civil'),
    ('FCCA-ICG',   'Información y Control de Gestión',           'ICG',   ARRAY['Control de Gestión'],    'FCCA',  'Carrera de Información y Control de Gestión'),
    ('FCET-PTLR',  'Ingeniería Petrolera',                       'PTLR',  ARRAY['Petrolera'],             'FCET',  'Carrera de Ingeniería Petrolera'),
    ('FCET-ALMT',  'Ingeniería de Alimentos',                    'ALMT',  ARRAY['Alimentos'],             'FCET',  'Carrera de Ingeniería de Alimentos'),
    ('FCET-QMC',   'Ingeniería Química',                         'QMC',   ARRAY['Química'],               'FCET',  'Carrera de Ingeniería Química'),
    ('FCET-CDP',   'Ingeniería en Control de Procesos',          'CDP',   ARRAY['Control de Procesos'],   'FCET',  'Carrera de Ingeniería en Control de Procesos'),
    ('FCET-ETMC',  'Ingeniería Electromecánica',                 'ETMC',  ARRAY['Electromecánica'],       'FCET',  'Carrera de Ingeniería Electromecánica'),
    ('FCV-MVZ',    'Medicina Veterinaria y Zootecnia',           'MVZ',   ARRAY['Veterinaria','Zootecnia'],'FCV',  'Carrera de Medicina Veterinaria y Zootecnia'),
    ('FCEE-FIN',   'Ingeniería Financiera',                      'FIN',   ARRAY['Financiera'],            'FCEE',  'Carrera de Ingeniería Financiera'),
    ('FCEE-COM',   'Ingeniería Comercial',                       'COM',   ARRAY['Comercial'],             'FCEE',  'Carrera de Ingeniería Comercial'),
    ('FCEE-ECO',   'Economía',                                   'ECO',   ARRAY['Economía'],              'FCEE',  'Carrera de Economía'),
    ('FCEE-CIN',   'Comercio Internacional',                     'CIN',   ARRAY['Comercio Internacional'],'FCEE',  'Carrera de Comercio Internacional')
) AS v(codigo, nombre, sigla, alias, fac_cod, descripcion)
JOIN public.unidad f ON f.codigo = v.fac_cod
ON CONFLICT (codigo) DO NOTHING;

-- =====================================================================
-- 3. CENTROS INTERNOS (tipo = 'centro', padre = carrera o facultad)
-- =====================================================================
INSERT INTO public.unidad (
  codigo, nombre, sigla, alias, tipo, padre_id,
  responsable, cargo_responsable, descripcion, servicios, correo, grupo_id
)
SELECT
  v.codigo, v.nombre, v.sigla, v.alias, 'centro', p.id,
  v.responsable, v.cargo_responsable, v.descripcion, v.servicios, v.correo, 16
FROM (
  VALUES
    ('CI-FICCT-INF', 'Centro Interno de Ingeniería Informática',           'CI-INF',   ARRAY['CEI','Centro de Informática'],    'FICCT-INF', 'Juan Pablo Vidal Yavi',                  'Stria. Ejecutiva',              'Los Centros Internos de la FICCT funcionan como el nexo oficial entre los estudiantes y las autoridades facultativas, brindando apoyo en gestiones académicas, capacitación técnica y bienestar estudiantil.', ARRAY['Sala de estudio','Sala de descanso'], 'ci.informatica@uagrm.edu.bo'),
    ('CI-FICCT-SIS', 'Centro Interno de Ingeniería en Sistemas',           'CI-SIS',   ARRAY['CES','Centro de Sistemas'],       'FICCT-SIS', 'Cristopher Naid Carballo López',         'Stria. Ejecutiva',              'Los Centros Internos de la FICCT funcionan como el nexo oficial entre los estudiantes y las autoridades facultativas, brindando apoyo en gestiones académicas, capacitación técnica y bienestar estudiantil.', ARRAY['Sala de estudio','Sala de descanso'], 'ci.sistemas@uagrm.edu.bo'),
    ('CI-FICCT-RED', 'Centro Interno de Redes y Telecomunicaciones',       'CI-RED',   ARRAY['CER','Centro de Redes'],          'FICCT-RED', 'Henzel Jefferson Saavedra Sandoval',     'Stria. Ejecutiva',              'Los Centros Internos de la FICCT funcionan como el nexo oficial entre los estudiantes y las autoridades facultativas, brindando apoyo en gestiones académicas, capacitación técnica y bienestar estudiantil.', ARRAY['Sala de estudio','Sala de descanso'], 'ci.redes@uagrm.edu.bo'),
    ('CI-FCET-CIV',  'Centro Interno de Ingeniería Civil',                 'CI-CIV',   ARRAY['CEIC','Centro de Civil'],         'FCET-CIV',  'Gabriel Chiri Quispe',                   'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Ingeniería Civil (FCET).', ARRAY['Banco de apuntes','Visitas técnicas','Trámites estudiantiles','Deportes'], 'ci.civil@uagrm.edu.bo'),
    ('CI-FCET-IND',  'Centro Interno de Ingeniería Industrial',            'CI-IND',   ARRAY['CEII','Centro de Industrial'],    'FCET-IND',  'Kevin Vargas Arancibia',                 'Stria. Ejecutiva',              'Representación estudiantil y apoyo académico de Ingeniería Industrial.', ARRAY['Orientación estudiantil','Seminarios','Casos de registro'], 'ci.industrial@uagrm.edu.bo'),
    ('CI-FCEE-ADM',  'Centro Interno de Administración de Empresas',       'CI-ADM',   ARRAY['CEAE','Centro de Administración'],'FCEE-ADM',  'Representación Estudiantil Administración','Presidente del Centro Interno','Centro Interno de Estudiantes de Administración de Empresas.', ARRAY['Bolsa de pasantías','Orientación académica','Gestión de becas'], 'ci.administracion@uagrm.edu.bo'),
    ('CI-FCCA-CON',  'Centro Interno de Contaduría Pública',               'CI-CON',   ARRAY['CECP','Centro de Auditoría'],     'FCCA-CON',  'Nataly Zambrana Caballero',              'Stria. Ejecutiva',              'Centro Interno de Contaduría Pública / Auditoría.', ARRAY['Asesoría de trámites','Cursos contables','Actividades culturales'], 'ci.contaduria@uagrm.edu.bo'),
    ('CI-FCHDA-ARQ', 'Centro Interno de Arquitectura',                     'CI-ARQ',   ARRAY['CEA','Centro de Arquitectura'],   'FCHDA-ARQ', 'Representación Estudiantil Arquitectura','Presidente del Centro Interno', 'Centro Interno de Estudiantes de Arquitectura (FCHDA).', ARRAY['Taller de maquetas','Banco de planos','Bienales y exposiciones'], 'ci.arquitectura@uagrm.edu.bo'),
    ('CI-FHUM-PSI',  'Centro Interno de Psicología',                       'CI-PSI',   ARRAY['CEP','Centro de Psicología'],     'FHUM-PSI',  'Representación Estudiantil Psicología',  'Presidente del Centro Interno', 'Centro Interno de Estudiantes de Psicología (FHUM).', ARRAY['Orientación estudiantil','Grupos de estudio','Jornadas académicas'], 'ci.psicologia@uagrm.edu.bo'),
    ('CI-FCSH-MED',  'Centro Interno de Medicina',                         'CI-MED',   ARRAY['CEM','Centro de Medicina'],       'FCSH-MED',  'Representación Estudiantil Medicina',    'Presidente del Centro Interno', 'Centro Interno de Estudiantes de Medicina (FCSH).', ARRAY['Banco de guías clínicas','Campañas de salud','Tutorías'], 'ci.medicina@uagrm.edu.bo'),
    ('CI-FCJPS-DER', 'Centro Interno de Derecho',                          'CI-DER',   ARRAY['CED','Centro de Derecho'],        'FCJPS-DER', 'Representación Estudiantil Derecho',     'Presidente del Centro Interno', 'Centro Interno de Estudiantes de la Facultad de Ciencias Jurídicas y Derecho.', ARRAY['Clínica jurídica estudiantil','Biblioteca jurídica','Trámites'], 'ci.derecho@uagrm.edu.bo'),
    ('CI-FPOL',      'Centro Interno Facultativo Politécnica',             'CI-FPOL',  ARRAY['CEPOL','Centro Politécnica'],     'FPOL',      'Representación Estudiantil Politécnica', 'Presidente del Centro Interno', 'Centro Interno de Estudiantes de la Facultad Politécnica.', ARRAY['Asistencia de inscripción','Préstamo de herramientas','Eventos deportivos'], 'ci.politecnica@uagrm.edu.bo'),
    ('CI-FPOL-OFM',  'Centro Interno de Ofimática',                        'CIOF',     ARRAY['CIOF','Centro de Ofimática'],     'FPOL-OFM',  'Estefany Anahí Díaz Lino',               'Presidente del Centro Interno', 'Centro Interno de Estudiantes de Ofimática (FPOL).', ARRAY['Sala de descanso','Impresión','Fotocopia'], NULL),
    ('CI-FPOL-MAET', 'Centro Interno de Ingeniería Metalúrgica y de Materiales', 'MAET', ARRAY['MAET','Centro de Metalurgia'],  'FPOL-MAET', 'Alcides Aponte Saucedo',                 'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Ingeniería Metalúrgica y de Materiales (FPOL).', ARRAY['Orientación estudiantil'], NULL),
    ('CI-FPOL-ETID', 'Centro Interno de Electricidad Industrial',          'ETID',     ARRAY['ETID','Centro de Electricidad'],  'FPOL-ETID', 'Miguel Ángel Cuéllar Rodríguez',         'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Electricidad Industrial (FPOL).', ARRAY['Sala de descanso','Fotocopia'], NULL),
    ('CI-FPOL-MEC',  'Centro Interno de Mecánica Automotriz',              'MEC',      ARRAY['MEC','Centro de Mecánica'],       'FPOL-MAUT', 'Nayeli Cuiray Vela',                     'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Mecánica Automotriz (FPOL).', ARRAY['Sala de descanso'], NULL),
    ('CI-FPOL-AGMS', 'Centro Interno de Agrimensura',                      'AGMS',     ARRAY['AGMS','Centro de Agrimensura'],   'FPOL-AGMS', 'Mario Josué Jaldín Román',               'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Agrimensura (FPOL).', ARRAY['Sala de descanso'], NULL),
    ('CI-FPOL-ETCC', 'Centro Interno de Electrónica y Comunicación',       'ETCC',     ARRAY['ETCC','Centro de Electrónica'],   'FPOL-ETCC', 'Felipe Condori Cabrera',                 'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Electrónica y Comunicación (FPOL).', ARRAY['Sala de descanso'], NULL),
    ('CI-FPOL-CTCV', 'Centro Interno de Construcción Civil',               'CTCV',     ARRAY['CTCV','Centro de Construcción'],  'FPOL-CTCV', 'Hugo Álvarez Bejarano',                  'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Construcción Civil (FPOL).', ARRAY['Sala de descanso'], NULL),
    ('CI-FCCA-CEICG','Centro Interno de Información y Control de Gestión', 'CEICG',    ARRAY['CEICG','Control de Gestión'],     'FCCA-ICG',  'Enrique Álvarez Pinto',                  'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Información y Control de Gestión (FCCA).', ARRAY['Kiosco','Sala de estudio','Sala de descanso'], NULL),
    ('CI-FCET-PTLR', 'Centro Interno de Ingeniería Petrolera',             'PTLR',     ARRAY['PTLR','Centro de Petrolera'],     'FCET-PTLR', 'Juan de Dios Mamani Rivera',             'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Ingeniería Petrolera (FCET).', ARRAY['Sala de descanso','Kiosco','Impresiones','Fotocopias'], NULL),
    ('CI-FCET-ALMT', 'Centro Interno de Ingeniería de Alimentos',          'ALMT',     ARRAY['ALMT','Centro de Alimentos'],     'FCET-ALMT', 'Herman Remberto Ribera Durán',           'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Ingeniería de Alimentos (FCET).', ARRAY['Kiosco','Impresiones','Fotocopias','Sala de estudio'], NULL),
    ('CI-FCET-QMC',  'Centro Interno de Ingeniería Química',               'QMC',      ARRAY['QMC','Centro de Química'],        'FCET-QMC',  'Gabriel Vargas Barriga',                 'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Ingeniería Química (FCET).', ARRAY['Kiosco','Sala de descanso','Impresiones','Fotocopias'], NULL),
    ('CI-FCET-CDP',  'Centro Interno de Control de Procesos',              'CDP',      ARRAY['CDP','Control de Procesos'],      'FCET-CDP',  'Humberto Villarroel Escobar',            'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Ingeniería en Control de Procesos (FCET).', ARRAY['Sala de descanso','Sala de estudio','Impresiones','Fotocopias'], NULL),
    ('CI-FCET-ETMC', 'Centro Interno de Ingeniería Electromecánica',       'ETMC',     ARRAY['ETMC','Centro Electromecánica'],  'FCET-ETMC', 'Óscar David Ramos Prada',                'Stria. Ejecutiva',              'Centro Interno de Estudiantes de Ingeniería Electromecánica (FCET).', ARRAY['Sala de estudio','Sala de descanso','Kiosco','Impresiones','Fotocopias'], NULL),
    ('CI-FCV-MVZ',   'Centro Interno de Ciencias Veterinarias',            'MVZ',      ARRAY['MVZ','Centro de Veterinaria'],    'FCV-MVZ',   'Victoria',                               'Presidente del Centro Interno', 'Centro Interno de Estudiantes de Ciencias Veterinarias (FCV).', ARRAY['Impresión','Insumos','Sala de descanso'], NULL),
    ('CI-FCEE-FIN',  'Centro Interno de Ingeniería Financiera',            'IF',       ARRAY['IF','Centro de Financiera'],      'FCEE-FIN',  'Julián',                                 'Presidente del Centro Interno', 'Centro Interno de Estudiantes de Ingeniería Financiera (FCEE).', ARRAY['Insumos','Fotocopias','Sala de descanso'], NULL),
    ('CI-FCEE-COM',  'Centro de Estudiantes de Ingeniería Comercial',      'CEIC',     ARRAY['CEIC','Centro de Comercial'],     'FCEE-COM',  'Micaela',                                'Presidente del Centro Interno', 'Centro de Estudiantes de Ingeniería Comercial (FCEE).', ARRAY['Sala de descanso','Insumos'], NULL),
    ('CI-FCEE-ECO',  'Centro Interno de Economía',                         'CIE',      ARRAY['CIE','Centro de Economía'],       'FCEE-ECO',  'Yaneth',                                 'Presidente del Centro Interno', 'Centro Interno de Estudiantes de Economía (FCEE).', ARRAY['Sala de descanso'], NULL),
    ('CI-FCEE-CIN',  'Centro Interno de Comercio Internacional',           'CICI',     ARRAY['CICI','Comercio Internacional'],  'FCEE-CIN',  'Micaela',                                'Presidente del Centro Interno', 'Centro Interno de Estudiantes de Comercio Internacional (FCEE).', ARRAY['Sala de descanso','Sala de juegos'], NULL)
) AS v(codigo, nombre, sigla, alias, padre_cod, responsable, cargo_responsable, descripcion, servicios, correo)
JOIN public.unidad p ON p.codigo = v.padre_cod
ON CONFLICT (codigo) DO NOTHING;

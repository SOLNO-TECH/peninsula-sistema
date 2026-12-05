export type Lang = 'es' | 'en'

export const LANG_KEY = 'peninsula_form_lang'

export function readLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'en' || saved === 'es') return saved
  } catch {
    /* ignore */
  }
  return 'es'
}

const copy = {
  es: {
    brandPlace: 'Nuevo Vallarta · México',
    heroTitle: 'Solicitud de ingreso',
    heroTitleEm: ' al residencial',
    heroLead:
      'Completa el formulario. La administración revisará y autorizará cada solicitud.',
    formTitle: 'Formulario de contacto',
    formIntro:
      'Los campos marcados son obligatorios. El correo debe estar autorizado y el trabajo dura como máximo 15 días.',
    successTitle: 'Solicitud enviada',
    successBody: 'Se notificó por correo a la administración.',
    departamento: 'Departamento',
    departamentoPh: 'Se llena con la unidad del correo',
    empresa: 'Empresa / Proveedor',
    empresaPh: 'Nombre de la empresa',
    trabajadores: 'Nombre de trabajadores',
    trabajadoresPh: 'Quiénes ingresarán',
    autorizado: 'Autorizado',
    autorizadoPh: 'Se llena con el estatus del correo',
    email: 'Correo electrónico',
    emailPh: 'Busca tu correo autorizado',
    emailHint: 'Solo puedes elegir un correo registrado del residencial.',
    emailEmpty: 'Escribe al menos 2 letras para buscar.',
    emailNoMatch: 'Ese correo no está autorizado.',
    emailMore: 'Sigue escribiendo para reducir la lista.',
    emailAmbiguous: 'Este correo tiene varias unidades. Elige una de la lista.',
    emailSeveral: 'Varios departamentos. Hay que elegir uno.',
    lockedHint: 'Dato del correo. No se puede cambiar.',
    departamentoChoosePh: 'Elige el departamento',
    departamentoChooseHint: 'Este correo tiene más de un departamento.',
    autorizadoChoosePh: 'Se llena al elegir el departamento',
    emailUnit: 'Unidad',
    telefono: 'Teléfono autorizado',
    telefonoPh: '+52 55 0000 0000',
    fechaInicio: 'Fecha inicio',
    fechaFin: 'Fecha fin',
    fechaHint: 'Máximo 15 días, incluyendo el día de inicio y el de fin.',
    tipoIngreso: 'Tipo de ingreso solicitado',
    descripcion: 'Descripción de actividades',
    descripcionPh: 'Describe el trabajo o motivo del ingreso…',
    selectPlaceholder: 'Selecciona una opción',
    clear: 'Limpiar',
    send: 'Enviar',
    sending: 'Enviando…',
    errDepartamento: 'Elige un correo para llenar el departamento',
    errDepartamentoChoose: 'Elige el departamento',
    errEmpresa: 'Indica la empresa o proveedor',
    errAutorizado: 'Elige un correo para llenar el estatus',
    errAutorizadoChoose: 'Se completa al elegir el departamento',
    errEmail: 'El correo es obligatorio',
    errEmailInvalid: 'Correo no válido',
    errEmailUnauthorized: 'Elige un correo de la lista autorizada.',
    errEmailUnit: 'Elige la unidad que corresponde a ese correo.',
    errFechaInicio: 'Indica la fecha de inicio',
    errFechaFin: 'Indica la fecha de fin',
    errFechaOrden: 'La fecha fin no puede ser anterior al inicio.',
    errFechaRango: 'El periodo no puede ser mayor a 15 días.',
    errTipo: 'Selecciona el tipo de ingreso',
    errDescripcion: 'Describe las actividades',
    errSubmit: 'No se pudo enviar. Revisa la conexión e intenta de nuevo.',
    propietario: 'Propietario',
    administrador: 'Administrador',
    mantenimiento: 'Mantenimiento',
    reparacion: 'Reparación',
    construccion: 'Construcción',
    mobiliario: 'Mobiliario',
    otro: 'Otro',
  },
  en: {
    brandPlace: 'Nuevo Vallarta · Mexico',
    heroTitle: 'Access request',
    heroTitleEm: ' to the residential',
    heroLead:
      'Complete the form. Management will review and authorize each request.',
    formTitle: 'Contact form',
    formIntro:
      'Marked fields are required. The email must be authorized and the work can last at most 15 days.',
    successTitle: 'Request submitted',
    successBody: 'Management was notified by email.',
    departamento: 'Unit / Department',
    departamentoPh: 'Filled with the email’s unit',
    empresa: 'Company / Vendor',
    empresaPh: 'Company name',
    trabajadores: 'Worker names',
    trabajadoresPh: 'Who will enter',
    autorizado: 'Authorized by',
    autorizadoPh: 'Filled with the role on the email',
    email: 'Email',
    emailPh: 'Search your authorized email',
    emailHint: 'You can only choose an email registered with the residential.',
    emailEmpty: 'Type at least 2 letters to search.',
    emailNoMatch: 'That email is not authorized.',
    emailMore: 'Keep typing to narrow the list.',
    emailAmbiguous: 'This email has several units. Choose one from the list.',
    emailSeveral: 'Several units. Choose one.',
    lockedHint: 'From the email. It cannot be changed.',
    departamentoChoosePh: 'Choose the unit',
    departamentoChooseHint: 'This email has more than one unit.',
    autorizadoChoosePh: 'Filled when you choose the unit',
    emailUnit: 'Unit',
    telefono: 'Authorized phone',
    telefonoPh: '+52 55 0000 0000',
    fechaInicio: 'Start date',
    fechaFin: 'End date',
    fechaHint: '15 days maximum, including the start and end dates.',
    tipoIngreso: 'Type of access requested',
    descripcion: 'Activity description',
    descripcionPh: 'Describe the work or reason for access…',
    selectPlaceholder: 'Select an option',
    clear: 'Clear',
    send: 'Submit',
    sending: 'Sending…',
    errDepartamento: 'Choose an email to fill the unit',
    errDepartamentoChoose: 'Choose the unit',
    errEmpresa: 'Enter the company or vendor',
    errAutorizado: 'Choose an email to fill the role',
    errAutorizadoChoose: 'Filled when you choose the unit',
    errEmail: 'Email is required',
    errEmailInvalid: 'Invalid email',
    errEmailUnauthorized: 'Choose an email from the authorized list.',
    errEmailUnit: 'Choose the unit that belongs to that email.',
    errFechaInicio: 'Enter the start date',
    errFechaFin: 'Enter the end date',
    errFechaOrden: 'The end date cannot be before the start date.',
    errFechaRango: 'The period cannot be longer than 15 days.',
    errTipo: 'Select the type of access',
    errDescripcion: 'Describe the activities',
    errSubmit: 'Could not submit. Check your connection and try again.',
    propietario: 'Owner',
    administrador: 'Administrator',
    mantenimiento: 'Maintenance',
    reparacion: 'Repair',
    construccion: 'Construction',
    mobiliario: 'Furnishings',
    otro: 'Other',
  },
} as const

export type FormCopy = {
  [K in keyof (typeof copy)['es']]: string
}

export function getFormCopy(lang: Lang): FormCopy {
  return copy[lang]
}

const STATUS_EN: Record<string, string> = {
  Propietario: 'Owner',
  Administrador: 'Administrator',
  'Fam. Aut.': 'Authorized family',
  Mantenimiento: 'Maintenance',
  Otro: 'Other',
  Asistente: 'Assistant',
  RLP: 'RLP',
  Amancay: 'Amancay',
}

export function statusLabel(status: string, lang: Lang) {
  if (lang === 'en') return STATUS_EN[status] ?? status
  return status
}

export function tipoIngresoOptions(lang: Lang) {
  const t = copy[lang]
  return [
    { value: 'mantenimiento', label: t.mantenimiento },
    { value: 'reparacion', label: t.reparacion },
    { value: 'construccion', label: t.construccion },
    { value: 'mobiliario', label: t.mobiliario },
    { value: 'otro', label: t.otro },
  ]
}

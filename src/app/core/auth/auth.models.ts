export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  email: string;
  password: string;
  telefono?: string;
  acepta_terminos: boolean;
  acepta_comercial?: boolean;
}

export interface CreateCiaSucursalRequest {
  nombre: string;
  codigo?: string;
  direccion: string;
  ubigeo?: string;
  cod_local?: string;
}

export interface CreateCiaRequest {
  ruc: string;
  razon_social: string;
  nombre_comercial?: string;
  logo_url?: string;
  ubigeo?: string;
  direccion: string;
  usuario_sol?: string;
  clave_sol_encriptada?: string;
  sunat_client_id?: string;
  sunat_client_secret_enc?: string;
  emite_igv?: boolean;
  cuenta_detraccion?: string;
  limite_retencion?: number;
  sucursal?: CreateCiaSucursalRequest;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  tenantId: string | null;
  sucursalId: string | null;
  nombre?: string;
  apellido_paterno?: string;
  apellido_materno?: string;
  permissions?: string[];
}

export interface AuthResponse {
  user: AuthUser;
  permissions?: string[];
}

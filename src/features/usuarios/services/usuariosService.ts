import { createCatalogService } from '../../../services/catalogService';
import { API_CONFIG } from '../../../config/api.config';
import type { IUsuario, IUsuarioCreateDto, IUsuarioUpdateDto } from '../../../types/usuario.types';

export const usuariosService = createCatalogService<IUsuario, IUsuarioCreateDto, IUsuarioUpdateDto>(API_CONFIG.ENDPOINTS.USUARIOS.BASE);

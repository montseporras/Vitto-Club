// PROMO-CATALOGO: pruebas de las reglas puras de las promociones del local.
import {
  normalizePromotionFields,
  photoOf,
  PROMOTION_ALREADY_ACTIVE,
  PROMOTION_ALREADY_INACTIVE,
  statusChangeError,
  type PromotionRecord,
} from './promotion-catalog.js';

const promotion: PromotionRecord = {
  id: 1,
  title: 'Pizza libre',
  description: 'Todos los viernes.',
  schedule: null,
  status: 'ACTIVE',
  horizontalPhotoPublicId: 'h-1',
  horizontalPhotoUrl: 'https://img/h-1.jpg',
  verticalPhotoPublicId: null,
  verticalPhotoUrl: null,
  createdAt: new Date('2026-12-01T12:00:00Z'),
  updatedAt: new Date('2026-12-01T12:00:00Z'),
};

describe('normalizePromotionFields', () => {
  it('recorta el título, la descripción y los días y horarios', () => {
    expect(normalizePromotionFields({ title: '  Pizza  ', description: ' Rica ', schedule: ' Viernes ' })).toEqual({
      title: 'Pizza',
      description: 'Rica',
      schedule: 'Viernes',
    });
  });

  it.each([[undefined], [null], [''], ['   ']])('días y horarios %p queda en null', (schedule) => {
    expect(normalizePromotionFields({ title: 'A', description: 'B', schedule }).schedule).toBeNull();
  });
});

describe('statusChangeError', () => {
  it('se puede activar una inactiva e inactivar una activa', () => {
    expect(statusChangeError('INACTIVE', 'ACTIVE')).toBeNull();
    expect(statusChangeError('ACTIVE', 'INACTIVE')).toBeNull();
  });

  it('no se puede activar una activa ni inactivar una inactiva', () => {
    expect(statusChangeError('ACTIVE', 'ACTIVE')).toBe(PROMOTION_ALREADY_ACTIVE);
    expect(statusChangeError('INACTIVE', 'INACTIVE')).toBe(PROMOTION_ALREADY_INACTIVE);
  });
});

describe('photoOf', () => {
  it('devuelve las columnas de la foto pedida', () => {
    expect(photoOf(promotion, 'HORIZONTAL')).toEqual({ publicId: 'h-1', url: 'https://img/h-1.jpg' });
    expect(photoOf(promotion, 'VERTICAL')).toEqual({ publicId: null, url: null });
  });
});

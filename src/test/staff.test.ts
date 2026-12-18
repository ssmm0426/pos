import { describe, it, expect } from 'vitest';
import { resolveUpdatedStaff } from '../components/StoreAndStaffModal';

describe('店舗・担当者マスタ更新ロジックのテスト', () => {
  it('担当者の追加・削除・名称変更時に選択中の担当者が適切に追従する', () => {
    const prevList = ['店長', 'スタッフA', 'スタッフB'];
    // Rename '店長' -> '山田店長' and add 'アルバイトC'
    const res = resolveUpdatedStaff(prevList, '店長', ['山田店長', 'スタッフA', 'スタッフB', 'アルバイトC']);
    expect(res.error).toBeUndefined();
    expect(res.cleanedStaff).toEqual(['山田店長', 'スタッフA', 'スタッフB', 'アルバイトC']);
    expect(res.nextActiveStaff).toBe('山田店長');
  });

  it('選択中の担当者が削除された場合は先頭の担当者に切り替わる', () => {
    const prevList = ['店長', 'スタッフA'];
    const res = resolveUpdatedStaff(prevList, 'スタッフA', ['店長']);
    expect(res.error).toBeUndefined();
    expect(res.cleanedStaff).toEqual(['店長']);
    expect(res.nextActiveStaff).toBe('店長');
  });

  it('空欄や重複する担当者名はエラーとして拒否される', () => {
    const emptyRes = resolveUpdatedStaff(['店長'], '店長', ['店長', '   ']);
    expect(emptyRes.error).toBeDefined();

    const dupRes = resolveUpdatedStaff(['店長', 'スタッフA'], '店長', ['店長', '店長']);
    expect(dupRes.error).toBeDefined();
  });
});

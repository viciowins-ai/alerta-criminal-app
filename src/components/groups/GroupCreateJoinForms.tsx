import React from 'react';
import { Plus, UserPlus } from 'lucide-react';

interface GroupCreateJoinFormsProps {
  isCreating: boolean;
  isJoining: boolean;
  newGroupName: string;
  joinCode: string;
  onStartCreate: () => void;
  onStartJoin: () => void;
  onCancelCreate: () => void;
  onCancelJoin: () => void;
  onChangeNewGroupName: (value: string) => void;
  onChangeJoinCode: (value: string) => void;
  onCreateGroup: (e: React.FormEvent) => void;
  onJoinGroup: (e: React.FormEvent) => void;
}

export function GroupCreateJoinForms({
  isCreating,
  isJoining,
  newGroupName,
  joinCode,
  onStartCreate,
  onStartJoin,
  onCancelCreate,
  onCancelJoin,
  onChangeNewGroupName,
  onChangeJoinCode,
  onCreateGroup,
  onJoinGroup,
}: GroupCreateJoinFormsProps) {
  return (
    <>
      <div className="flex gap-3 mb-8">
        <button
          onClick={onStartCreate}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 font-medium transition-colors shadow-sm"
        >
          <Plus size={18} />
          Criar Grupo Privado
        </button>
        <button
          onClick={onStartJoin}
          className="flex-1 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 font-medium transition-colors"
        >
          <UserPlus size={18} />
          Entrar
        </button>
      </div>

      {isCreating && (
        <form onSubmit={onCreateGroup} className="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-8 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-white font-bold mb-3">Criar Novo Grupo Privado</h3>
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => onChangeNewGroupName(e.target.value)}
            placeholder="Ex: Moradores da Rua das Flores"
            className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 mb-3 focus:outline-none focus:border-blue-500"
            required
          />
          <div className="flex gap-2">
            <button type="button" onClick={onCancelCreate} className="flex-1 py-2 text-slate-400 font-medium">Cancelar</button>
            <button type="submit" className="flex-1 bg-blue-600 text-white rounded-lg py-2 font-medium">Criar</button>
          </div>
        </form>
      )}

      {isJoining && (
        <form onSubmit={onJoinGroup} className="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-8 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-white font-bold mb-3">Entrar com Código</h3>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => onChangeJoinCode(e.target.value.toUpperCase())}
            placeholder="Digite o código de 6 dígitos"
            className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 mb-3 focus:outline-none focus:border-blue-500 text-center uppercase tracking-widest font-bold"
            maxLength={6}
            required
          />
          <div className="flex gap-2">
            <button type="button" onClick={onCancelJoin} className="flex-1 py-2 text-slate-400 font-medium">Cancelar</button>
            <button type="submit" className="flex-1 bg-blue-600 text-white rounded-lg py-2 font-medium">Entrar</button>
          </div>
        </form>
      )}
    </>
  );
}

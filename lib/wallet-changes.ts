import { ComputeBudgetProgram, Transaction } from '@solana/web3.js';

export function safeWalletChanges(original: Transaction, signed: Transaction) {
  if (original.recentBlockhash !== signed.recentBlockhash || !original.feePayer?.equals(signed.feePayer!)) return false;
  const additional = signed.instructions.filter(i => i.programId.equals(ComputeBudgetProgram.programId));
  if (original.instructions.some(i => i.programId.equals(ComputeBudgetProgram.programId)) || additional.length > 2) return false;
  const types = new Set<number>();
  for (const instruction of additional) {
    const type = instruction.data[0];
    if (instruction.keys.length || types.has(type) || !((type === 2 && instruction.data.length === 5 && instruction.data.readUInt32LE(1) <= 1_400_000) || (type === 3 && instruction.data.length === 9))) return false;
    types.add(type);
  }
  const paymentInstructions = signed.instructions.filter(i => !i.programId.equals(ComputeBudgetProgram.programId));
  if (paymentInstructions.length !== original.instructions.length) return false;
  return paymentInstructions.every((instruction, index) => {
    const expected = original.instructions[index];
    return instruction.programId.equals(expected.programId) && instruction.data.equals(expected.data) && instruction.keys.length === expected.keys.length && instruction.keys.every((key, n) => key.pubkey.equals(expected.keys[n].pubkey) && key.isSigner === expected.keys[n].isSigner && key.isWritable === expected.keys[n].isWritable);
  });
}

// Lets several people borrow in the same few seconds.
//
// A Stellar transaction may only touch the storage keys, and write the number of bytes,
// that its simulation reported. Loans are numbered in order, so if someone else borrows
// between simulation and execution, this loan gets a later number and the network rejects
// it. Declaring the next few numbers up front avoids that; unused ones cost almost nothing.

import { Address, nativeToScVal, rpc, xdr } from '@stellar/stellar-sdk';

const OTHERS = 6;
const LOAN_BYTES = 700; // a stored loan takes about 460 bytes, more with a margin call
const EXTRA_FEE = 200_000n; // stroops (0.02 XLM), upper bound for the extra declarations

const loanKey = (contractId, id) =>
  xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: new Address(contractId).toScAddress(),
      key: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol('Loan'), nativeToScVal(id, { type: 'u64' })]),
      durability: xdr.ContractDataDurability.persistent,
    }),
  );

/** Widen a simulated `borrow` transaction. Call before signing. */
export function makeRoomForOthers(tx, contractId) {
  const first = tx.result.unwrap?.() ?? tx.result;
  const builder = tx.simulation.transactionData;
  const { resources, resourceFee } = builder.build();
  const known = new Set(builder.getReadWrite().map((k) => k.toXdr('base64')));
  const keys = Array.from({ length: OTHERS }, (_, i) => loanKey(contractId, first + BigInt(i + 1)));
  if (!known.has(loanKey(contractId, first).toXdr('base64'))) {
    throw new Error('The contract no longer stores loans under the expected key');
  }

  builder
    .appendFootprint([], keys.filter((k) => !known.has(k.toXdr('base64'))))
    .setResources(
      Math.ceil(Number(resources.instructions) * 1.1),
      resources.diskReadBytes,
      resources.writeBytes + OTHERS * LOAN_BYTES,
    )
    .setResourceFee(BigInt(resourceFee) + EXTRA_FEE);

  // The SDK keeps a copy of the first simulation and would sign that one.
  delete tx.simulationTransactionData;
  delete tx.simulationResult;
  tx.built = rpc.assembleTransaction(tx.built, tx.simulation).build();
}

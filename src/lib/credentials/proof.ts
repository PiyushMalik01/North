import { createHash, createPublicKey, sign, verify, type KeyObject } from 'node:crypto';
import { base58Decode, base58Encode } from './base58';
import { canonicalize } from './jcs';

/**
 * Data Integrity proofs with the `eddsa-jcs-2022` cryptosuite (W3C VC Data
 * Integrity EdDSA Cryptosuites v1.0): the signature covers
 * SHA-256(JCS(proof options)) followed by SHA-256(JCS(document without proof)).
 */
export const CRYPTOSUITE = 'eddsa-jcs-2022';

export interface Proof {
  type: 'DataIntegrityProof';
  cryptosuite: typeof CRYPTOSUITE;
  created: string;
  verificationMethod: string;
  proofPurpose: 'assertionMethod';
  proofValue?: string;
}

type Doc = Record<string, unknown> & { '@context': unknown };

function hashData(doc: Doc, options: Omit<Proof, 'proofValue'>): Buffer {
  const config = { ...options, '@context': doc['@context'] };
  const sha = (s: string) => createHash('sha256').update(s, 'utf8').digest();
  return Buffer.concat([sha(canonicalize(config)), sha(canonicalize(doc))]);
}

export function addProof(
  doc: Doc,
  privateKey: KeyObject,
  verificationMethod: string,
  created = new Date()
): Doc & { proof: Proof } {
  const options: Omit<Proof, 'proofValue'> = {
    type: 'DataIntegrityProof',
    cryptosuite: CRYPTOSUITE,
    created: created.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    verificationMethod,
    proofPurpose: 'assertionMethod',
  };
  const signature = sign(null, hashData(doc, options), privateKey);
  return { ...doc, proof: { ...options, proofValue: `z${base58Encode(signature)}` } };
}

/** True only when the proof is this cryptosuite and the signature matches `publicKey`. */
export function verifyProof(secured: Record<string, unknown>, publicKey: KeyObject): boolean {
  const { proof, ...doc } = secured as Doc & { proof?: Proof };
  if (!proof || proof.type !== 'DataIntegrityProof' || proof.cryptosuite !== CRYPTOSUITE)
    return false;
  if (typeof proof.proofValue !== 'string' || !proof.proofValue.startsWith('z')) return false;
  const { proofValue, ...options } = proof;
  try {
    return verify(
      null,
      hashData(doc as Doc, options),
      publicKey,
      Buffer.from(base58Decode(proofValue.slice(1)))
    );
  } catch {
    return false;
  }
}

/** Multikey form of an Ed25519 public key: `z` + base58btc(0xed01 + 32 raw bytes). */
export function publicKeyMultibase(publicKey: KeyObject): string {
  const raw = Buffer.from(publicKey.export({ format: 'jwk' }).x as string, 'base64url');
  return `z${base58Encode(Buffer.concat([Buffer.from([0xed, 0x01]), raw]))}`;
}

export function publicKeyFromPem(pem: string): KeyObject {
  return createPublicKey(pem);
}

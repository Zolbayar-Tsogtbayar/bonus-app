/** Shapes shared by the API routes and the client. */
export type BonusDTO = {
  id: number;
  amount: number;
  note: string | null;
  createdAt: number;
  givenByName: string | null;
};

export type MemberDTO = {
  id: number;
  name: string;
  bonuses: BonusDTO[];
};

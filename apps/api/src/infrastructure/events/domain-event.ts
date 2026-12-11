export interface DomainEvent<TPayload> {
  readonly name: string;
  readonly payload: TPayload;
  readonly occurredAt: Date;
}

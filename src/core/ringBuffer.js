export class RingBuffer {
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('capacity 必须是正整数');
    this.capacity = capacity;
    this.items = new Array(capacity);
    this.head = 0;
    this.size = 0;
  }

  push(value) {
    this.items[(this.head + this.size) % this.capacity] = value;
    if (this.size < this.capacity) this.size += 1;
    else this.head = (this.head + 1) % this.capacity;
  }

  at(index) {
    if (index < 0 || index >= this.size) return undefined;
    return this.items[(this.head + index) % this.capacity];
  }

  clear() {
    this.head = 0;
    this.size = 0;
  }

  toArray() {
    return Array.from({ length: this.size }, (_, index) => this.at(index));
  }

  *[Symbol.iterator]() {
    for (let index = 0; index < this.size; index++) yield this.at(index);
  }
}


import { CommonQuestion } from './types';

export const BASE_URL = 'http://localhost:8081/api';

export const SUGGESTED_QUESTIONS: CommonQuestion[] = [
  { id: '1', text: '如何在 Java 中实现单例模式？' },
  { id: '2', text: '请解释一下 React 的虚拟 DOM 原理。' },
  { id: '3', text: '常用的 HTTP 状态码有哪些？' },
  { id: '4', text: '什么是数据库索引，它是如何工作的？' },
  { id: '5', text: '快速排序的时间复杂度是多少？' },
  { id: '6', text: '如何准备互联网大厂的前端面试？' },
  { id: '7', text: 'TypeScript 中的 Interface 和 Type 有什么区别？' },
  { id: '8', text: 'Spring Boot 中的 @RestController 注解有什么作用？' },
  { id: '9', text: 'Redis 常见的应用场景有哪些？' },
  { id: '10', text: '如何优化 Web 页面的加载性能？' }
];

export const MAX_INT_32 = 2147483647;

export const generateMemoryId = (): number => {
  // Ensure we generate a positive integer within 32-bit signed int range (Java int)
  return Math.floor(Math.random() * (MAX_INT_32 - 1)) + 1;
};

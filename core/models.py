# -*- coding: utf-8 -*-
"""
Core Django Models

Session, Intent, PromptHistory 등 핵심 데이터 모델 정의
"""

import uuid
from django.db import models
from django.utils import timezone


class Session(models.Model):
    """
    사용자 세션 모델
    
    대화 세션의 상태와 컨텍스트를 관리합니다.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role = models.TextField(
        default="당신은 전문 AI 어시스턴트입니다.",
        help_text="AI의 역할 정의"
    )
    task = models.TextField(
        blank=True,
        help_text="수행할 작업 명세"
    )
    context = models.JSONField(
        default=dict,
        help_text="대화 컨텍스트 (딕셔너리)"
    )
    constraints = models.JSONField(
        default=list,
        help_text="제약 조건 (리스트)"
    )
    user_preferences = models.JSONField(
        default=dict,
        help_text="학습된 사용자 선호도"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'sessions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['-created_at']),
        ]
    
    def __str__(self):
        return f"Session {str(self.id)[:8]} - {self.created_at.strftime('%Y-%m-%d %H:%M')}"


class Intent(models.Model):
    """
    의도 분석 결과 모델
    
    사용자 입력에서 파싱된 의도를 저장합니다.
    """
    
    COGNITIVE_GOALS = [
        ('알기', '알기 - 정보 획득'),
        ('하기', '하기 - 문제 해결'),
        ('만들기', '만들기 - 생성/창작'),
        ('배우기', '배우기 - 학습'),
    ]
    
    SPECIFICITY_LEVELS = [
        ('LOW', '낮음 - 추상적'),
        ('MEDIUM', '중간 - 범주적'),
        ('HIGH', '높음 - 구체적'),
    ]
    
    COMPLETENESS_LEVELS = [
        ('INCOMPLETE', '불완전 - 정보 부족'),
        ('PARTIAL', '부분적 - 일부 정보만'),
        ('COMPLETE', '완전 - 충분한 정보'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        Session,
        on_delete=models.CASCADE,
        related_name='intents',
        null=True,
        blank=True,
        help_text="연관된 세션"
    )
    user_input = models.TextField(
        help_text="원본 사용자 입력"
    )
    cognitive_goal = models.CharField(
        max_length=50,
        choices=COGNITIVE_GOALS,
        help_text="인지적 목표"
    )
    specificity = models.CharField(
        max_length=20,
        choices=SPECIFICITY_LEVELS,
        help_text="구체성 수준"
    )
    completeness = models.CharField(
        max_length=20,
        choices=COMPLETENESS_LEVELS,
        help_text="완결성"
    )
    primary_entities = models.JSONField(
        default=list,
        help_text="핵심 엔티티/키워드 (리스트)"
    )
    constraints = models.JSONField(
        default=list,
        help_text="제약조건 (리스트)"
    )
    confidence = models.FloatField(
        help_text="신뢰도 (0.0 - 1.0)"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'intents'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['-created_at']),
            models.Index(fields=['session', '-created_at']),
            models.Index(fields=['confidence']),
        ]
    
    def __str__(self):
        return f"Intent: {self.cognitive_goal} ({self.confidence:.2f}) - {self.user_input[:50]}"


class Question(models.Model):
    """
    컨텍스트 질문 모델
    
    Intent에서 생성된 질문들을 저장합니다.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    intent = models.ForeignKey(
        Intent,
        on_delete=models.CASCADE,
        related_name='questions',
        help_text="연관된 Intent"
    )
    text = models.TextField(
        help_text="질문 내용"
    )
    priority = models.IntegerField(
        default=3,
        help_text="우선순위 (1=최고, 5=최저)"
    )
    rationale = models.TextField(
        help_text="왜 이 질문이 필요한가"
    )
    options = models.JSONField(
        default=list,
        blank=True,
        help_text="선택지 (리스트)"
    )
    default_value = models.TextField(
        blank=True,
        help_text="기본값"
    )
    user_answer = models.TextField(
        blank=True,
        help_text="사용자 답변"
    )
    answered_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="답변 시각"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'questions'
        ordering = ['priority', 'created_at']
        indexes = [
            models.Index(fields=['intent', 'priority']),
        ]
    
    def __str__(self):
        return f"Q (P{self.priority}): {self.text[:50]}"


class PromptHistory(models.Model):
    """
    프롬프트 이력 모델
    
    생성된 프롬프트와 LLM 응답을 추적하고 캐싱에 활용합니다.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        Session,
        on_delete=models.CASCADE,
        related_name='prompt_history',
        null=True,
        blank=True,
        help_text="연관된 세션"
    )
    prompt_hash = models.CharField(
        max_length=64,
        db_index=True,
        help_text="프롬프트 SHA256 해시 (캐싱용)"
    )
    original_prompt = models.TextField(
        help_text="원본 프롬프트"
    )
    synthesized_prompt = models.TextField(
        help_text="합성/최적화된 프롬프트"
    )
    model_used = models.CharField(
        max_length=100,
        help_text="사용된 모델명"
    )
    provider = models.CharField(
        max_length=50,
        default='openai',
        help_text="LLM 제공자"
    )
    response = models.TextField(
        help_text="LLM 응답"
    )
    tokens_used = models.IntegerField(
        default=0,
        help_text="사용된 토큰 수"
    )
    temperature = models.FloatField(
        default=0.7,
        help_text="생성 온도"
    )
    quality_level = models.CharField(
        max_length=20,
        default='balanced',
        help_text="품질 수준 (low/balanced/high)"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'prompt_history'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['prompt_hash']),
            models.Index(fields=['-created_at']),
            models.Index(fields=['session', '-created_at']),
            models.Index(fields=['model_used']),
        ]
    
    def __str__(self):
        return f"Prompt ({self.model_used}) - {self.created_at.strftime('%Y-%m-%d %H:%M')}"


class Feedback(models.Model):
    """
    피드백 모델
    
    사용자 피드백을 수집하고 학습에 활용합니다.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        Session,
        on_delete=models.CASCADE,
        related_name='feedbacks',
        help_text="연관된 세션"
    )
    prompt_history = models.ForeignKey(
        PromptHistory,
        on_delete=models.CASCADE,
        related_name='feedbacks',
        null=True,
        blank=True,
        help_text="연관된 프롬프트 이력"
    )
    feedback_text = models.TextField(
        help_text="피드백 내용"
    )
    sentiment = models.CharField(
        max_length=20,
        choices=[
            ('positive', '긍정'),
            ('neutral', '중립'),
            ('negative', '부정'),
        ],
        default='neutral',
        help_text="감정 분류"
    )
    applied_adjustments = models.JSONField(
        default=list,
        help_text="적용된 조정사항 (리스트)"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'feedbacks'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['session', '-created_at']),
            models.Index(fields=['sentiment']),
        ]
    
    def __str__(self):
        return f"Feedback ({self.sentiment}) - {self.feedback_text[:50]}"

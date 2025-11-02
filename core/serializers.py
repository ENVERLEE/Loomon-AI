# -*- coding: utf-8 -*-
"""
Django REST Framework Serializers

API 요청/응답을 위한 직렬화 클래스들
"""

from rest_framework import serializers
from .models import Session, Intent, Question, PromptHistory, Feedback


class SessionSerializer(serializers.ModelSerializer):
    """Session 직렬화"""
    
    class Meta:
        model = Session
        fields = [
            'id', 'role', 'task', 'context', 'constraints',
            'user_preferences', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class IntentSerializer(serializers.ModelSerializer):
    """Intent 직렬화"""
    session = serializers.PrimaryKeyRelatedField(read_only=True)
    
    class Meta:
        model = Intent
        fields = [
            'id', 'session', 'user_input', 'cognitive_goal',
            'specificity', 'completeness', 'primary_entities',
            'constraints', 'confidence', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class QuestionSerializer(serializers.ModelSerializer):
    """Question 직렬화"""
    intent = serializers.PrimaryKeyRelatedField(read_only=True)
    
    class Meta:
        model = Question
        fields = [
            'id', 'intent', 'text', 'priority', 'rationale',
            'options', 'default_value', 'user_answer',
            'answered_at', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class PromptHistorySerializer(serializers.ModelSerializer):
    """PromptHistory 직렬화"""
    session = serializers.PrimaryKeyRelatedField(read_only=True)
    
    class Meta:
        model = PromptHistory
        fields = [
            'id', 'session', 'prompt_hash', 'original_prompt',
            'synthesized_prompt', 'model_used', 'provider',
            'response', 'tokens_used', 'temperature',
            'quality_level', 'created_at'
        ]
        read_only_fields = ['id', 'prompt_hash', 'created_at']


class FeedbackSerializer(serializers.ModelSerializer):
    """Feedback 직렬화"""
    session = serializers.PrimaryKeyRelatedField(read_only=True)
    prompt_history = serializers.PrimaryKeyRelatedField(read_only=True)
    
    class Meta:
        model = Feedback
        fields = [
            'id', 'session', 'prompt_history', 'feedback_text',
            'sentiment', 'applied_adjustments', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


# API 요청/응답용 Serializers

class IntentParseRequestSerializer(serializers.Serializer):
    """Intent 파싱 요청"""
    user_input = serializers.CharField(required=True, help_text="사용자 입력")
    session_id = serializers.UUIDField(required=False, help_text="세션 ID (선택적)")
    history = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        help_text="대화 히스토리"
    )


class IntentParseResponseSerializer(serializers.Serializer):
    """Intent 파싱 응답"""
    intent = IntentSerializer()
    session_id = serializers.UUIDField()
    needs_clarification = serializers.BooleanField()


class ContextQuestionsRequestSerializer(serializers.Serializer):
    """컨텍스트 질문 요청"""
    session_id = serializers.UUIDField(required=True, help_text="세션 ID")
    intent_id = serializers.UUIDField(required=False, help_text="Intent ID (선택적)")


class QuestionItemSerializer(serializers.Serializer):
    """질문 아이템 (QuestionItem 클래스용)"""
    text = serializers.CharField()
    priority = serializers.IntegerField()
    rationale = serializers.CharField()
    options = serializers.ListField(child=serializers.CharField(), required=False)
    default = serializers.CharField(required=False, allow_null=True)


class ContextQuestionsResponseSerializer(serializers.Serializer):
    """컨텍스트 질문 응답"""
    session_id = serializers.UUIDField()
    questions = QuestionItemSerializer(many=True)


class AnswerQuestionRequestSerializer(serializers.Serializer):
    """질문 답변 요청"""
    session_id = serializers.UUIDField(required=True)
    question_text = serializers.CharField(required=True)
    answer = serializers.CharField(required=True)


class PromptSynthesizeRequestSerializer(serializers.Serializer):
    """프롬프트 합성 요청"""
    session_id = serializers.UUIDField(required=True)
    user_input = serializers.CharField(required=False, help_text="사용자 입력 (선택적)")
    output_format = serializers.CharField(required=False, help_text="출력 형식 (선택적)")


class PromptSynthesizeResponseSerializer(serializers.Serializer):
    """프롬프트 합성 응답"""
    session_id = serializers.UUIDField()
    synthesized_prompt = serializers.CharField()
    estimated_tokens = serializers.IntegerField()


class LLMGenerateRequestSerializer(serializers.Serializer):
    """LLM 생성 요청"""
    session_id = serializers.UUIDField(required=True)
    prompt = serializers.CharField(required=False, help_text="프롬프트 (없으면 자동 합성)")
    user_input = serializers.CharField(required=False, help_text="사용자 입력")
    quality = serializers.ChoiceField(
        choices=['low', 'balanced', 'high'],
        default='balanced',
        help_text="품질 수준"
    )
    temperature = serializers.FloatField(
        required=False,
        min_value=0.0,
        max_value=2.0,
        help_text="생성 온도"
    )
    max_tokens = serializers.IntegerField(required=False, help_text="최대 토큰 수")
    internet_mode = serializers.BooleanField(
        default=False,
        help_text="인터넷 검색 모드 (Perplexity Sonar 사용)"
    )
    specificity_level = serializers.ChoiceField(
        choices=['짧음', '간결', '보통', '구체적', '매우 구체적'],
        default='매우 구체적',
        help_text="답변의 구체성 수준"
    )


class LLMGenerateResponseSerializer(serializers.Serializer):
    """LLM 생성 응답"""
    session_id = serializers.UUIDField()
    prompt_history_id = serializers.UUIDField()
    model_used = serializers.CharField()
    provider = serializers.CharField()
    response = serializers.CharField()
    tokens_used = serializers.IntegerField()
    quality_level = serializers.CharField()


class FeedbackRequestSerializer(serializers.Serializer):
    """피드백 요청"""
    session_id = serializers.UUIDField(required=True)
    feedback_text = serializers.CharField(required=True)
    sentiment = serializers.ChoiceField(
        choices=['positive', 'neutral', 'negative'],
        default='neutral'
    )
    prompt_history_id = serializers.UUIDField(required=False)


class SessionSummarySerializer(serializers.Serializer):
    """세션 요약"""
    session_id = serializers.UUIDField()
    created_at = serializers.DateTimeField()
    updated_at = serializers.DateTimeField()
    role = serializers.CharField()
    task = serializers.CharField()
    context_size = serializers.IntegerField()
    constraints_count = serializers.IntegerField()
    intents_count = serializers.IntegerField()
    prompt_history_count = serializers.IntegerField()
    feedbacks_count = serializers.IntegerField()
    user_preferences = serializers.JSONField()


# -*- coding: utf-8 -*-
"""
Core App URL Configuration
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    SessionViewSet,
    IntentViewSet,
    QuestionViewSet,
    PromptHistoryViewSet,
    FeedbackViewSet,
    IntentParseView,
    ContextQuestionsView,
    AnswerQuestionView,
    PromptSynthesizeView,
    LLMGenerateView,
    FeedbackCreateView,
)

# Router for ViewSets
router = DefaultRouter()
router.register(r'sessions', SessionViewSet, basename='session')
router.register(r'intents', IntentViewSet, basename='intent')
router.register(r'questions', QuestionViewSet, basename='question')
router.register(r'prompt-history', PromptHistoryViewSet, basename='prompthistory')
router.register(r'feedbacks', FeedbackViewSet, basename='feedback')

urlpatterns = [
    # ViewSets
    path('', include(router.urls)),
    
    # Custom API Views
    path('intent/parse/', IntentParseView.as_view(), name='intent-parse'),
    path('context/questions/', ContextQuestionsView.as_view(), name='context-questions'),
    path('context/answer/', AnswerQuestionView.as_view(), name='context-answer'),
    path('prompt/synthesize/', PromptSynthesizeView.as_view(), name='prompt-synthesize'),
    path('llm/generate/', LLMGenerateView.as_view(), name='llm-generate'),
    path('feedback/', FeedbackCreateView.as_view(), name='feedback-create'),
]


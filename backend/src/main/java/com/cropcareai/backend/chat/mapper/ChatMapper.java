package com.cropcareai.backend.chat.mapper;

import com.cropcareai.backend.chat.model.ChatMessage;
import com.cropcareai.backend.chat.model.ChatSession;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface ChatMapper {
    ChatSession findSessionById(@Param("id") Long id);
    ChatSession findSessionByUserIdAndDiagnosisId(@Param("userId") Long userId, @Param("diagnosisId") Long diagnosisId);
    List<ChatSession> findSessionsByUserId(@Param("userId") Long userId);
    List<ChatSession> findAllSessions();
    int insertSession(ChatSession chatSession);
    int updateSession(ChatSession chatSession);
    int deleteSessionById(@Param("id") Long id);

    ChatMessage findMessageById(@Param("id") Long id);
    List<ChatMessage> findMessagesBySessionId(@Param("sessionId") Long sessionId);
    int insertMessage(ChatMessage chatMessage);
    int updateMessage(ChatMessage chatMessage);
    int deleteMessageById(@Param("id") Long id);
    int deleteMessagesBySessionId(@Param("sessionId") Long sessionId);
}
